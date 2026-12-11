import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";

import express from "express";
import multer from "multer";
import sharp from "sharp";

import { renderSite } from "./templates/index.js";
import { landingPage } from "./views/landing.js";
import { previewPage } from "./views/preview.js";
import { quizPage } from "./views/quiz.js";
import { waitingPage } from "./views/waiting.js";
import { errorPage } from "./views/shared.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
const PORT = Number(process.env.PORT || 8795);
const LEADS_DIR = path.join(DATA_DIR, "leads");

const ID_RE = /^[a-z0-9]{10}$/;
const PHOTO_RE = /^\d{2}\.jpg$/;
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_PHOTOS = 10;

const PROPERTY_TYPES = new Set(["apartamento", "moradia", "outro"]);
const TIME_ON_MARKET = new Set(["ainda-nao", "menos-1-mes", "1-3-meses", "3-6-meses", "mais-6-meses"]);
const CONTACT_TYPES = new Set(["whatsapp", "telefone", "email"]);
const ALLOWED_HIGHLIGHTS = new Set([
  "vista mar",
  "varanda ou terraço",
  "jardim",
  "piscina",
  "garagem",
  "renovada",
  "muita luz natural",
  "zona sossegada",
  "perto de escolas",
  "perto de transportes",
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = status < 500;
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

await mkdir(LEADS_DIR, { recursive: true });

function leadDir(id) {
  return path.join(LEADS_DIR, id);
}

function leadFile(id) {
  return path.join(leadDir(id), "lead.json");
}

function newId() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 10; i += 1) id += alphabet[crypto.randomInt(alphabet.length)];
  return id;
}

async function uniqueId() {
  for (let i = 0; i < 20; i += 1) {
    const id = newId();
    try {
      await stat(leadDir(id));
    } catch {
      return id;
    }
  }
  throw new HttpError(500, "Não foi possível criar um identificador. Tente novamente.");
}

async function writeJsonAtomic(file, value) {
  const tmp = `${file}.${crypto.randomBytes(5).toString("hex")}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tmp, file);
}

async function readLead(id) {
  if (!ID_RE.test(String(id || ""))) return null;
  try {
    const raw = await readFile(leadFile(id), "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readContent(id) {
  if (!ID_RE.test(String(id || ""))) return null;
  try {
    const raw = await readFile(path.join(leadDir(id), "content.json"), "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function text(value) {
  if (Array.isArray(value)) return String(value[0] ?? "").trim();
  return String(value ?? "").trim();
}

function integerField(value, label, { min, max }) {
  const raw = text(value).replace(/[^\d.-]/g, "");
  if (!raw) throw new HttpError(400, `Falta ${label}.`);
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label} inválido.`);
  }
  return n;
}

function validateLead(body, files) {
  const propertyType = text(body.propertyType);
  if (!PROPERTY_TYPES.has(propertyType)) {
    throw new HttpError(400, "Escolha o tipo de imóvel.");
  }

  const localidade = text(body.localidade);
  if (!localidade) throw new HttpError(400, "Indique a localidade do imóvel.");
  if (localidade.length > 120) throw new HttpError(400, "A localidade é demasiado longa.");
  const zona = text(body.zona);
  if (zona.length > 120) throw new HttpError(400, "A zona é demasiado longa.");
  const location = zona ? `${localidade}, ${zona}` : localidade;

  const priceRaw = text(body.price);
  if (!priceRaw) throw new HttpError(400, "Indique o preço pedido.");
  const price = Number(priceRaw.replace(/[^\d.-]/g, ""));
  if (!Number.isInteger(price) || price <= 0) {
    throw new HttpError(400, "Indique um preço válido, em euros.");
  }

  const bedrooms = integerField(body.bedrooms, "o número de quartos", { min: 0, max: 40 });
  const bathrooms = integerField(body.bathrooms, "o número de casas de banho", { min: 0, max: 40 });
  const areaM2 = integerField(body.areaM2, "a área", { min: 1, max: 100000 });

  const rawHighlights = Array.isArray(body.highlights) ? body.highlights : [body.highlights].filter(Boolean);
  const highlights = [];
  for (const item of rawHighlights) {
    const value = text(item);
    if (ALLOWED_HIGHLIGHTS.has(value) && !highlights.includes(value)) highlights.push(value);
  }

  const description = text(body.description);
  if (description.length > 1000) {
    throw new HttpError(400, "A descrição pode ter no máximo 1000 caracteres.");
  }

  const timeOnMarket = text(body.timeOnMarket);
  if (!TIME_ON_MARKET.has(timeOnMarket)) {
    throw new HttpError(400, "Indique há quanto tempo o imóvel está no mercado.");
  }

  if (!Array.isArray(files) || files.length === 0) {
    throw new HttpError(400, "Adicione pelo menos uma fotografia do imóvel.");
  }
  if (files.length > MAX_PHOTOS) {
    throw new HttpError(400, "Pode enviar no máximo 10 fotografias.");
  }

  const sellerName = text(body.sellerName);
  if (!sellerName) throw new HttpError(400, "Indique o seu nome.");
  if (sellerName.length > 120) throw new HttpError(400, "O nome é demasiado longo.");

  const contactType = text(body.contactType);
  if (!CONTACT_TYPES.has(contactType)) {
    throw new HttpError(400, "Escolha como prefere ser contactado.");
  }

  const contactValue = text(body.contactValue);
  if (!contactValue) throw new HttpError(400, "Indique o seu contacto.");
  if (contactValue.length > 200) throw new HttpError(400, "O contacto é demasiado longo.");

  if (contactType === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)) {
      throw new HttpError(400, "Indique um endereço de email válido.");
    }
  } else {
    const digits = contactValue.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) {
      throw new HttpError(400, "Indique um número de telefone válido, com indicativo.");
    }
  }

  return {
    propertyType,
    location,
    price,
    bedrooms,
    bathrooms,
    areaM2,
    highlights,
    description,
    timeOnMarket,
    sellerName,
    contactType,
    contactValue,
  };
}

async function savePhotos(id, files) {
  const dir = path.join(leadDir(id), "photos");
  await mkdir(dir, { recursive: true });
  const names = [];
  for (let i = 0; i < files.length; i += 1) {
    const name = `${String(i + 1).padStart(2, "0")}.jpg`;
    const target = path.join(dir, name);
    try {
      await sharp(files[i].buffer, { limitInputPixels: 120_000_000 })
        .rotate()
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 82, mozjpeg: true })
        .toFile(target);
    } catch {
      throw new HttpError(400, `Não foi possível ler a fotografia ${i + 1}. Verifique se é uma imagem válida.`);
    }
    names.push(name);
  }
  return names;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_BYTES, files: MAX_PHOTOS, fields: 80 },
});

function receivePhotos(req, res, next) {
  upload.array("photos", MAX_PHOTOS)(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_COUNT") {
      return next(new HttpError(400, "Pode enviar no máximo 10 fotografias."));
    }
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new HttpError(400, "Cada fotografia pode ter no máximo 15 MB."));
    }
    return next(new HttpError(400, "Não foi possível receber as fotografias. Tente novamente."));
  });
}

const app = express();
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.set("X-Content-Type-Options", "nosniff");
  next();
});

app.use("/public", express.static(path.join(__dirname, "public"), { maxAge: "1h" }));

app.get("/", (req, res) => {
  res.type("html").send(landingPage());
});

app.get("/quiz", (req, res) => {
  res.type("html").send(quizPage());
});

app.post(
  "/api/leads",
  receivePhotos,
  wrap(async (req, res) => {
    const id = await uniqueId();
    const dir = leadDir(id);
    await mkdir(dir, { recursive: true });
    try {
      const answers = validateLead(req.body, req.files);
      const photos = await savePhotos(id, req.files);
      const now = new Date().toISOString();
      const lead = {
        id,
        createdAt: now,
        status: "queued",
        statusUpdatedAt: now,
        attempts: 0,
        error: null,
        answers,
        photos,
      };
      await writeJsonAtomic(leadFile(id), lead);
      res.redirect(303, `/p/${id}`);
    } catch (err) {
      await rm(dir, { recursive: true, force: true });
      throw err;
    }
  })
);

app.get(
  "/p/:id",
  wrap(async (req, res) => {
    const lead = await readLead(req.params.id);
    if (!lead) throw new HttpError(404, "Não encontrámos este imóvel.");
    res.type("html").send(previewPage(lead));
  })
);

app.post(
  "/p/:id/build",
  wrap(async (req, res) => {
    const lead = await readLead(req.params.id);
    if (!lead) throw new HttpError(404, "Não encontrámos este imóvel.");

    if (lead.status === "failed" && lead.attempts < 3) {
      lead.status = "queued";
      lead.statusUpdatedAt = new Date().toISOString();
      lead.error = null;
      await writeJsonAtomic(leadFile(lead.id), lead);
    }
    res.redirect(303, `/w/${lead.id}`);
  })
);

app.get(
  "/w/:id",
  wrap(async (req, res) => {
    const lead = await readLead(req.params.id);
    if (!lead) throw new HttpError(404, "Não encontrámos este pedido.");
    if (lead.status === "done") return res.redirect(303, `/s/${lead.id}/`);
    res.type("html").send(waitingPage(lead));
  })
);

app.get(
  "/api/leads/:id/status",
  wrap(async (req, res) => {
    const lead = await readLead(req.params.id);
    res.set("Cache-Control", "no-store");
    if (!lead) return res.status(404).json({ error: "not found" });
    res.json({
      status: lead.status,
      statusUpdatedAt: lead.statusUpdatedAt,
      error: lead.error,
    });
  })
);

app.get("/p/:id/photos/:file", (req, res, next) => {
  const { id, file } = req.params;
  if (!ID_RE.test(id) || !PHOTO_RE.test(file)) return next(new HttpError(404, "Fotografia não encontrada."));
  const target = path.join(leadDir(id), "photos", file);
  res.sendFile(target, { headers: { "Cache-Control": "public, max-age=3600" } }, (err) => {
    if (!err) return;
    if (res.headersSent) return;
    next(new HttpError(404, "Fotografia não encontrada."));
  });
});

app.get(
  "/s/:id/photos/:file",
  wrap(async (req, res, next) => {
    const { id, file } = req.params;
    if (!ID_RE.test(id) || !PHOTO_RE.test(file)) {
      throw new HttpError(404, "Fotografia não encontrada.");
    }
    const lead = await readLead(id);
    if (!lead || lead.status !== "done") {
      throw new HttpError(404, "Fotografia não encontrada.");
    }
    const target = path.join(leadDir(id), "photos", file);
    res.sendFile(target, { headers: { "Cache-Control": "public, max-age=3600" } }, (err) => {
      if (!err) return;
      if (res.headersSent) return;
      next(new HttpError(404, "Fotografia não encontrada."));
    });
  })
);

app.get(
  "/s/:id",
  wrap(async (req, res) => {
    const { id } = req.params;
    if (!ID_RE.test(id)) throw new HttpError(404, "Site não encontrado.");
    const lead = await readLead(id);
    if (!lead || lead.status !== "done") throw new HttpError(404, "Site não encontrado.");
    const content = await readContent(id);
    if (!content) throw new HttpError(404, "Site não encontrado.");

    res.set("Cache-Control", "no-store");
    res.type("html").send(
      renderSite({
        lead,
        content,
        baseUrl: `/s/${id}/`,
      })
    );
  })
);

app.get("/healthz", (req, res) => {
  res.type("text/plain").send("ok");
});

app.use((req, res) => {
  res.status(404).type("html").send(
    errorPage({
      status: 404,
      title: "Página não encontrada",
      message: "O endereço que procura não existe ou já não está disponível.",
    })
  );
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number(err.status) || 500;
  if (status >= 500) console.error(err);
  res.status(status).type("html").send(
    errorPage({
      status,
      title: status === 404 ? "Página não encontrada" : status < 500 ? "Não foi possível continuar" : "Ocorreu um erro",
      message:
        err.expose && err.message
          ? err.message
          : "Não foi possível concluir o pedido. Tente novamente dentro de momentos.",
    })
  );
});

app.listen(PORT, () => {
  console.log(`Casas app a ouvir em http://localhost:${PORT} (dados em ${DATA_DIR})`);
});
