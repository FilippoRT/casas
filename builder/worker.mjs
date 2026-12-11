import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createWriteStream } from "node:fs";
import { validateSite } from "./validate.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..");
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(REPO_ROOT, "data");
const LEADS_DIR = path.join(DATA_DIR, "leads");
const SITES_DIR = path.join(DATA_DIR, "sites");
const BUILDS_DIR = path.join(DATA_DIR, "builds");
const PROMPT_PATH = path.join(HERE, "prompt.md");

const ID_PATTERN = /^[a-z0-9]{10}$/;
const POLL_INTERVAL_MS = 5000;
const CONTAINER_IMAGE = "casas-builder";
const CONTAINER_NETWORK = "casas-sandbox";

const BUILD_TIMEOUT_MS = (() => {
  const value = Number(process.env.BUILD_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : 20 * 60 * 1000;
})();

function log(message) {
  console.log(`[worker] ${new Date().toISOString()} ${message}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isDryRun() {
  return ["1", "true", "yes"].includes(
    String(process.env.DRY_RUN ?? "").toLowerCase(),
  );
}

function assertId(id) {
  if (!ID_PATTERN.test(String(id))) {
    throw new Error(`invalid lead id: ${id}`);
  }
}

function leadFile(id) {
  assertId(id);
  return path.join(LEADS_DIR, id, "lead.json");
}

function attemptsOf(lead) {
  return Number.isInteger(lead.attempts) && lead.attempts >= 0
    ? lead.attempts
    : 0;
}

function shortError(error) {
  const message =
    error instanceof Error ? error.message : String(error ?? "unknown error");
  return message.replace(/\s+/g, " ").trim().slice(0, 400);
}

async function writeJsonAtomic(file, value) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.${randomBytes(5).toString("hex")}.tmp`;
  await fsp.writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await fsp.rename(temporary, file);
}

async function readLead(id) {
  return JSON.parse(await fsp.readFile(leadFile(id), "utf8"));
}

async function updateLead(id, mutate) {
  const file = leadFile(id);
  const lead = JSON.parse(await fsp.readFile(file, "utf8"));
  const outcome = mutate(lead);
  if (outcome === false) return null;
  lead.statusUpdatedAt = new Date().toISOString();
  await writeJsonAtomic(file, lead);
  return lead;
}

async function listLeadIds() {
  try {
    const entries = await fsp.readdir(LEADS_DIR, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && ID_PATTERN.test(entry.name))
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

export async function recoverBuilding() {
  let recovered = 0;
  for (const id of await listLeadIds()) {
    try {
      const lead = await updateLead(id, (record) => {
        if (record.status !== "building") return false;
        record.status = "queued";
        record.error = null;
        return true;
      });
      if (lead) {
        recovered += 1;
        log(`requeued interrupted build ${id}`);
      }
    } catch (error) {
      log(`could not recover ${id}: ${shortError(error)}`);
    }
  }
  return recovered;
}

export async function findOldestQueued() {
  const leads = [];
  for (const id of await listLeadIds()) {
    try {
      const lead = await readLead(id);
      if (lead.status === "queued") leads.push(lead);
    } catch (error) {
      log(`could not read ${id}: ${shortError(error)}`);
    }
  }
  leads.sort((left, right) => {
    const leftTime = String(left.createdAt ?? "");
    const rightTime = String(right.createdAt ?? "");
    return (
      leftTime.localeCompare(rightTime) ||
      String(left.id).localeCompare(String(right.id))
    );
  });
  return leads[0] ?? null;
}

export async function claimLead(id) {
  return updateLead(id, (lead) => {
    if (lead.status !== "queued") return false;
    lead.status = "building";
    lead.attempts = attemptsOf(lead) + 1;
    lead.error = null;
    return true;
  });
}

async function forceBuilding(id) {
  return updateLead(id, (lead) => {
    lead.status = "building";
    lead.attempts = attemptsOf(lead) + 1;
    lead.error = null;
    return true;
  });
}

async function setDone(id) {
  return updateLead(id, (lead) => {
    lead.status = "done";
    lead.error = null;
    return true;
  });
}

async function setFailed(id, message) {
  const error = shortError(message);
  return updateLead(id, (lead) => {
    lead.status = "failed";
    lead.error = error;
    return true;
  });
}

function safePhotoName(name) {
  return (
    typeof name === "string" &&
    name !== "" &&
    name !== "." &&
    name !== ".." &&
    path.basename(name) === name
  );
}

async function prepareWork(lead) {
  const id = lead.id;
  assertId(id);

  const buildDir = path.join(BUILDS_DIR, id);
  const workDir = path.join(buildDir, "work");
  const siteDir = path.join(workDir, "site");
  const workPhotosDir = path.join(workDir, "photos");
  const sitePhotosDir = path.join(siteDir, "photos");
  const photos = Array.isArray(lead.photos) ? lead.photos : [];

  await fsp.rm(workDir, { recursive: true, force: true });
  await fsp.mkdir(workPhotosDir, { recursive: true });
  await fsp.mkdir(sitePhotosDir, { recursive: true });

  for (const name of photos) {
    if (!safePhotoName(name)) {
      throw new Error(`invalid photo name: ${String(name)}`);
    }
    const source = path.join(LEADS_DIR, id, "photos", name);
    await fsp.copyFile(source, path.join(workPhotosDir, name));
    await fsp.copyFile(source, path.join(sitePhotosDir, name));
  }

  const workLead = {
    answers:
      lead.answers && typeof lead.answers === "object" ? lead.answers : {},
    photos,
  };
  await writeJsonAtomic(path.join(workDir, "lead.json"), workLead);

  return { buildDir, workDir, siteDir, workLead };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatNumber(value) {
  return new Intl.NumberFormat("pt-PT").format(value).replace(/\u00a0/g, " ");
}

function contactHref(answers) {
  const type = String(answers.contactType ?? "").toLowerCase();
  const value = String(answers.contactValue ?? "").trim();
  if (type === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    return digits ? `https://wa.me/${digits}` : "#";
  }
  if (type === "telefone" || type === "phone") {
    return `tel:${value.replace(/\s+/g, "")}`;
  }
  if (type === "email" || type === "e-mail") {
    return `mailto:${value}`;
  }
  return "#";
}

function dryRunHtml(lead) {
  const answers = lead.answers ?? {};
  const photos = Array.isArray(lead.photos) ? lead.photos : [];
  const propertyType = String(answers.propertyType ?? "").toLowerCase();
  const propertyLabel =
    propertyType === "apartamento"
      ? "Apartamento"
      : propertyType === "moradia"
        ? "Moradia"
        : "Casa";
  const location = String(answers.location ?? "").trim();
  const sellerName = String(answers.sellerName ?? "").trim();
  const contact = escapeHtml(contactHref(answers));
  const price =
    typeof answers.price === "number" && Number.isFinite(answers.price)
      ? `${formatNumber(answers.price)} €`
      : "";
  const area =
    typeof answers.areaM2 === "number" && Number.isFinite(answers.areaM2)
      ? `${formatNumber(answers.areaM2)} m²`
      : "";
  const facts = [
    propertyLabel,
    location,
    price,
    answers.bedrooms ? `${answers.bedrooms} quartos` : "",
    answers.bathrooms ? `${answers.bathrooms} casas de banho` : "",
    area,
  ].filter(Boolean);
  const highlights = Array.isArray(answers.highlights)
    ? answers.highlights.filter((item) => typeof item === "string")
    : [];
  const description = String(answers.description ?? "").trim();
  const gallery = photos
    .map(
      (name, index) => `
        <button class="photo" type="button" data-full="photos/${escapeHtml(name)}">
          <img src="photos/${escapeHtml(name)}" alt="Fotografia ${index + 1} de ${escapeHtml(propertyLabel)} em ${escapeHtml(location)}" loading="lazy" decoding="async">
        </button>`,
    )
    .join("");
  const hero = photos[0]
    ? `<img class="hero-image" src="photos/${escapeHtml(photos[0])}" alt="${escapeHtml(propertyLabel)} em ${escapeHtml(location)}">`
    : `<div class="hero-image hero-empty"></div>`;
  const map = location
    ? `<iframe title="Mapa de ${escapeHtml(location)}" src="https://maps.google.com/maps?q=${encodeURIComponent(location)}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`
    : "";
  const contactLabel = sellerName ? `Falar com ${escapeHtml(sellerName)}` : "Contactar";

  return `<!doctype html>
<html lang="pt-PT">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(propertyLabel)} em ${escapeHtml(location)}</title>
  <style>
    :root { --ink: #202421; --paper: #faf8f4; --accent: #285a52; --muted: #6b6f6a; }
    * { box-sizing: border-box; }
    html { scroll-behavior: smooth; }
    body { margin: 0; background: var(--paper); color: var(--ink); font-family: system-ui, sans-serif; line-height: 1.6; }
    img { display: block; max-width: 100%; }
    a { color: inherit; }
    .wrap { width: min(100% - 2.5rem, 1120px); margin-inline: auto; }
    .hero { position: relative; min-height: 78svh; display: flex; align-items: flex-end; color: white; overflow: hidden; }
    .hero-image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .hero-empty { background: linear-gradient(135deg, #285a52, #d8cbb7); }
    .hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,.08), rgba(0,0,0,.68)); }
    .hero-content { position: relative; z-index: 1; padding-block: 3rem 4rem; width: 100%; }
    .eyebrow { margin: 0 0 .5rem; text-transform: uppercase; letter-spacing: .16em; font-size: .75rem; }
    h1 { margin: 0; font-size: clamp(2.5rem, 10vw, 5.5rem); line-height: 1; letter-spacing: -.03em; }
    .price { margin: 1rem 0 0; font-size: clamp(1.4rem, 5vw, 2rem); font-weight: 600; }
    main section { padding-block: clamp(3.5rem, 9vw, 7rem); }
    .facts { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; border-block: 1px solid #d8d4cc; padding-block: 1rem; }
    .facts span { font-size: .95rem; }
    h2 { font-size: clamp(1.8rem, 5vw, 3rem); line-height: 1.1; margin: 0 0 1.5rem; letter-spacing: -.02em; }
    .description { max-width: 68ch; font-size: 1.05rem; }
    .chips { display: flex; flex-wrap: wrap; gap: .5rem; padding: 0; margin: 0; list-style: none; }
    .chips li { border: 1px solid #cfc9bd; border-radius: 999px; padding: .5rem .9rem; font-size: .9rem; }
    .gallery { display: grid; grid-template-columns: repeat(2, 1fr); gap: .75rem; }
    .photo { border: 0; padding: 0; background: none; cursor: zoom-in; }
    .photo img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
    .map iframe { width: 100%; height: 380px; border: 0; display: block; }
    .contact { text-align: center; }
    .button { display: inline-flex; align-items: center; justify-content: center; min-height: 56px; padding: .9rem 1.5rem; border-radius: 999px; background: var(--accent); color: white; text-decoration: none; font-weight: 600; }
    .sticky { position: fixed; z-index: 20; left: 1rem; right: 1rem; bottom: max(1rem, env(safe-area-inset-bottom)); display: flex; align-items: center; justify-content: center; min-height: 56px; border-radius: 999px; background: var(--accent); color: white; text-decoration: none; font-weight: 600; box-shadow: 0 10px 30px rgba(0,0,0,.18); }
    body { padding-bottom: 5.5rem; }
    footer { padding-block: 2rem; color: var(--muted); font-size: .9rem; }
    .lightbox { position: fixed; inset: 0; z-index: 50; background: rgba(15,18,16,.94); display: grid; place-items: center; padding: 1rem; }
    .lightbox[hidden] { display: none; }
    .lightbox img { max-width: 100%; max-height: 88vh; object-fit: contain; }
    .close { position: absolute; top: 1rem; right: 1rem; min-width: 48px; min-height: 48px; border: 0; border-radius: 50%; background: white; font-size: 1.5rem; cursor: pointer; }
    @media (min-width: 760px) {
      .gallery { grid-template-columns: repeat(3, 1fr); }
      .sticky { left: auto; right: 1.5rem; width: auto; padding-inline: 1.6rem; }
    }
  </style>
</head>
<body>
  <header class="hero">
    ${hero}
    <div class="hero-content wrap">
      <p class="eyebrow">${escapeHtml(location)}</p>
      <h1>${escapeHtml(propertyLabel)}${location ? ` em ${escapeHtml(location)}` : ""}</h1>
      ${price ? `<p class="price">${escapeHtml(price)}</p>` : ""}
    </div>
  </header>
  <main>
    <section class="wrap">
      <div class="facts">${facts.map((fact) => `<span>${escapeHtml(fact)}</span>`).join("")}</div>
    </section>
    ${
      description || facts.length
        ? `<section class="wrap"><h2>Sobre esta casa</h2><p class="description">${escapeHtml(description || "Uma casa apresentada com fotografias e detalhes fornecidos pelo vendedor.")}</p></section>`
        : ""
    }
    ${
      highlights.length
        ? `<section class="wrap"><h2>Destaques</h2><ul class="chips">${highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`
        : ""
    }
    ${
      photos.length
        ? `<section class="wrap"><h2>Galeria</h2><div class="gallery">${gallery}</div></section>`
        : ""
    }
    ${
      map
        ? `<section class="wrap map"><h2>Localização</h2>${map}</section>`
        : ""
    }
    <section class="wrap contact">
      <h2>Quer visitar?</h2>
      <p>Fale diretamente com ${sellerName ? escapeHtml(sellerName) : "o vendedor"}.</p>
      <a class="button" href="${contact}">${contactLabel}</a>
    </section>
  </main>
  <footer class="wrap"><p>Contacto direto com o vendedor.</p></footer>
  <a class="sticky" href="${contact}">${contactLabel}</a>
  <div class="lightbox" id="lightbox" hidden>
    <button class="close" type="button" aria-label="Fechar">×</button>
    <img alt="">
  </div>
  <script>
    (() => {
      const lightbox = document.getElementById("lightbox");
      const image = lightbox.querySelector("img");
      const close = lightbox.querySelector(".close");
      const photos = [...document.querySelectorAll(".photo")];
      let current = 0;
      const show = (index) => {
        current = (index + photos.length) % photos.length;
        image.src = photos[current].dataset.full;
        image.alt = photos[current].querySelector("img").alt;
        lightbox.hidden = false;
      };
      const hide = () => { lightbox.hidden = true; };
      photos.forEach((button, index) => button.addEventListener("click", () => show(index)));
      close.addEventListener("click", hide);
      lightbox.addEventListener("click", (event) => { if (event.target === lightbox) hide(); });
      document.addEventListener("keydown", (event) => {
        if (lightbox.hidden) return;
        if (event.key === "Escape") hide();
        if (event.key === "ArrowRight") show(current + 1);
        if (event.key === "ArrowLeft") show(current - 1);
      });
    })();
  </script>
</body>
</html>
`;
}

function killContainer(name) {
  return new Promise((resolve) => {
    const child = spawn("docker", ["kill", name], { stdio: "ignore" });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve();
    }, 15000);
    child.once("error", () => {
      clearTimeout(timer);
      resolve();
    });
    child.once("close", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function runDocker(id, workDir, prompt, logPath) {
  const containerName = `casas-build-${id}`;
  const args = [
    "run",
    "--rm",
    "--name",
    containerName,
    "--network",
    CONTAINER_NETWORK,
    "--cpus",
    "1",
    "--memory",
    "1536m",
    "--pids-limit",
    "512",
    "--cap-drop",
    "ALL",
    "--security-opt",
    "no-new-privileges",
    // Run as the host user so the agent can write the bind-mounted work folder.
    "--user",
    `${process.getuid()}:${process.getgid()}`,
    "-v",
    `${workDir}:/work`,
    CONTAINER_IMAGE,
    "opencode",
    "run",
    "-m",
    "opencode/deepseek-v4.1-flash-free",
    "--variant",
    "high",
    prompt,
  ];

  return new Promise((resolve, reject) => {
    const output = createWriteStream(logPath, { flags: "a" });
    output.write(`\n===== ${new Date().toISOString()} opencode run =====\n`);
    output.on("error", () => {});

    let settled = false;
    let timedOut = false;
    const child = spawn("docker", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    const timer = setTimeout(() => {
      if (settled) return;
      timedOut = true;
      output.write(
        `\n===== timeout after ${BUILD_TIMEOUT_MS} ms; killing ${containerName} =====\n`,
      );
      void killContainer(containerName);
      child.kill("SIGKILL");
    }, BUILD_TIMEOUT_MS);

    child.stdout.pipe(output, { end: false });
    child.stderr.pipe(output, { end: false });

    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      output.end(`\n===== could not start docker: ${error.message} =====\n`);
      reject(error);
    });

    child.once("close", (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      output.end(
        `\n===== exit code ${code}${signal ? `, signal ${signal}` : ""} =====\n`,
      );
      resolve({ code, signal, timedOut });
    });
  });
}

function repairPrompt(prompt, errors) {
  const formatted = errors
    .slice(0, 30)
    .map((error) => `- ${String(error).slice(0, 500)}`)
    .join("\n");
  return `${prompt}

---

## Correction needed

Your previous attempt in \`/work/site\` did not pass validation. Open
\`/work/site/index.html\`, fix it in place, and keep all previous requirements. Validation
errors:

${formatted}

Run the same self-check again: every photo referenced and present, the exact seller
contact link, no external scripts, and under 1 MB excluding photos. Then stop.`;
}

async function runAgent(prompt, { id, workDir, siteDir, logPath, workLead }) {
  if (isDryRun()) {
    if (process.env.DRY_RUN_FIXTURE) {
      const source = path.resolve(process.env.DRY_RUN_FIXTURE);
      await fsp.copyFile(source, path.join(siteDir, "index.html"));
      await fsp.appendFile(
        logPath,
        `\n===== DRY_RUN copied ${source} =====\n`,
        "utf8",
      );
      return;
    }
    await fsp.writeFile(
      path.join(siteDir, "index.html"),
      dryRunHtml(workLead),
      "utf8",
    );
    await fsp.appendFile(
      logPath,
      "\n===== DRY_RUN generated fixture index.html =====\n",
      "utf8",
    );
    return;
  }

  const result = await runDocker(id, workDir, prompt, logPath);
  if (result.timedOut) {
    throw new Error(`build timed out after ${BUILD_TIMEOUT_MS} ms`);
  }
  if (result.code !== 0) {
    throw new Error(`opencode exited with code ${result.code}`);
  }
}

async function publishSite(id, siteDir) {
  assertId(id);
  await fsp.mkdir(SITES_DIR, { recursive: true });
  const target = path.join(SITES_DIR, id);
  const token = `${process.pid}-${randomBytes(5).toString("hex")}`;
  const temporary = path.join(SITES_DIR, `.${id}.new-${token}`);
  const previous = path.join(SITES_DIR, `.${id}.old-${token}`);

  await fsp.rm(temporary, { recursive: true, force: true });
  await fsp.cp(siteDir, temporary, {
    recursive: true,
    force: true,
    errorOnExist: false,
  });

  let movedPrevious = false;
  try {
    await fsp.rename(target, previous);
    movedPrevious = true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  try {
    await fsp.rename(temporary, target);
  } catch (error) {
    if (movedPrevious) {
      try {
        await fsp.rename(previous, target);
      } catch {}
    }
    throw error;
  }

  if (movedPrevious) {
    await fsp.rm(previous, { recursive: true, force: true });
  }
}

async function executeBuild(lead) {
  const id = lead.id;
  try {
    const prompt = await fsp.readFile(PROMPT_PATH, "utf8");
    if (!prompt.trim()) throw new Error("builder/prompt.md is empty");

    const { buildDir, workDir, siteDir, workLead } = await prepareWork(lead);
    const logPath = path.join(buildDir, "build.log");
    await fsp.appendFile(
      logPath,
      `\n===== job ${id}, attempt ${attemptsOf(lead)} =====\n`,
      "utf8",
    );
    log(`building ${id} (attempt ${attemptsOf(lead)})`);

    await runAgent(prompt, { id, workDir, siteDir, logPath, workLead });
    let validation = await validateSite(workDir, workLead);

    if (!validation.ok) {
      log(`validation failed for ${id}: ${validation.errors.join(" | ")}`);
      await fsp.appendFile(
        logPath,
        `\n===== validation failed =====\n${validation.errors
          .map((error) => `- ${error}`)
          .join("\n")}\n`,
        "utf8",
      );
      await runAgent(repairPrompt(prompt, validation.errors), {
        id,
        workDir,
        siteDir,
        logPath,
        workLead,
      });
      validation = await validateSite(workDir, workLead);
    }

    if (!validation.ok) {
      throw new Error(`validation failed: ${validation.errors.join("; ")}`);
    }

    await publishSite(id, siteDir);
    await setDone(id);
    log(`done ${id}`);
  } catch (error) {
    const message = shortError(error);
    log(`failed ${id}: ${message}`);
    try {
      await setFailed(id, message);
    } catch (statusError) {
      log(`could not mark ${id} as failed: ${shortError(statusError)}`);
    }
  }
}

export async function buildOnce(id) {
  assertId(id);
  const lead = await forceBuilding(id);
  if (!lead) throw new Error(`could not set ${id} to building`);
  await executeBuild(lead);
  return readLead(id);
}

async function runLoop() {
  const recovered = await recoverBuilding();
  if (recovered > 0) log(`recovered ${recovered} interrupted build(s)`);

  for (;;) {
    const queued = await findOldestQueued();
    if (!queued) {
      await sleep(POLL_INTERVAL_MS);
      continue;
    }
    const claimed = await claimLead(queued.id);
    if (!claimed) continue;
    await executeBuild(claimed);
  }
}

async function main() {
  const [command, id] = process.argv.slice(2);

  if (command === "--once") {
    if (!id) {
      console.error("Usage: node builder/worker.mjs --once <id>");
      process.exitCode = 2;
      return;
    }
    try {
      const result = await buildOnce(id);
      log(`--once finished ${id} with status ${result.status}`);
      if (result.status !== "done") process.exitCode = 1;
    } catch (error) {
      log(`--once failed: ${shortError(error)}`);
      process.exitCode = 1;
    }
    return;
  }

  if (command) {
    console.error("Usage: node builder/worker.mjs [--once <id>]");
    process.exitCode = 2;
    return;
  }

  await runLoop();
}

const invokedDirectly =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (invokedDirectly) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
