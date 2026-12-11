import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_SITE_BYTES = 1024 * 1024;

function normalizeLead(lead) {
  if (!lead || typeof lead !== "object") {
    return { answers: {}, photos: [] };
  }
  if (lead.answers && typeof lead.answers === "object") {
    return {
      answers: lead.answers,
      photos: Array.isArray(lead.photos) ? lead.photos : [],
    };
  }
  return {
    answers: lead,
    photos: Array.isArray(lead.photos) ? lead.photos : [],
  };
}

function decodeHtml(value) {
  return String(value)
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#0*60;|&lt;/gi, "<")
    .replace(/&#0*62;|&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    );
}

function matchValue(match) {
  return decodeHtml(match[1] ?? match[2] ?? match[3] ?? "").trim();
}

function extractHrefs(html) {
  const hrefs = [];
  const pattern = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  for (const match of html.matchAll(pattern)) {
    const value = matchValue(match);
    if (value) hrefs.push(value);
  }
  return hrefs;
}

function extractScriptSources(html) {
  const sources = [];
  const pattern =
    /<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi;
  for (const match of html.matchAll(pattern)) {
    const value = matchValue(match);
    if (value) sources.push(value);
  }
  return sources;
}

function extractReferencedUrls(html) {
  const urls = [];
  const attributePattern =
    /\b(?:src|href|poster|data-src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  for (const match of html.matchAll(attributePattern)) {
    const value = matchValue(match);
    if (value) urls.push(value);
  }

  const srcsetPattern = /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  for (const match of html.matchAll(srcsetPattern)) {
    const value = matchValue(match);
    for (const candidate of value.split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) urls.push(url);
    }
  }

  const cssPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;
  for (const match of html.matchAll(cssPattern)) {
    const value = matchValue(match);
    if (value) urls.push(value);
  }

  return urls;
}

function resolveLocalReference(reference, siteDir) {
  let value = reference.trim();
  if (!value || value.startsWith("#")) return null;
  if (/^(?:data|blob|javascript|mailto|tel):/i.test(value)) return null;

  value = value.split("#")[0].split("?")[0];
  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }
  if (!value) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
  if (value.startsWith("//")) return null;

  value = value.replace(/\\/g, "/");
  if (value.startsWith("/")) return path.join(siteDir, value);
  return path.resolve(siteDir, value);
}

function samePath(left, right) {
  return path.normalize(left) === path.normalize(right);
}

async function pathExists(file) {
  try {
    const stat = await fsp.lstat(file);
    return stat.isFile();
  } catch {
    return false;
  }
}

function digitsOnly(value) {
  return String(value).replace(/\D/g, "");
}

function contactMatches(hrefs, answers) {
  const type = String(answers.contactType ?? "").trim().toLowerCase();
  const value = String(answers.contactValue ?? "").trim();

  if (!type || !value) {
    return { ok: false, reason: "seller contact type or value is missing" };
  }

  if (type === "whatsapp") {
    const expected = digitsOnly(value);
    if (!expected) {
      return { ok: false, reason: "WhatsApp contact has no digits" };
    }
    for (const href of hrefs) {
      if (!/^https:\/\/wa\.me\//i.test(href)) continue;
      let url;
      try {
        url = new URL(href);
      } catch {
        continue;
      }
      if (url.hostname.toLowerCase() !== "wa.me") continue;
      if (digitsOnly(url.pathname) === expected) {
        return { ok: true };
      }
    }
    return {
      ok: false,
      reason: `missing https://wa.me/${expected} link for the seller's WhatsApp`,
    };
  }

  if (type === "telefone" || type === "phone" || type === "telemovel") {
    const expected = digitsOnly(value);
    if (!expected) {
      return { ok: false, reason: "telephone contact has no digits" };
    }
    for (const href of hrefs) {
      if (!/^tel:/i.test(href)) continue;
      if (digitsOnly(href.slice(4).split("?")[0]) === expected) {
        return { ok: true };
      }
    }
    return {
      ok: false,
      reason: `missing tel: link matching the seller's telephone`,
    };
  }

  if (type === "email" || type === "e-mail") {
    const expected = value.toLowerCase();
    for (const href of hrefs) {
      if (!/^mailto:/i.test(href)) continue;
      let address = href.slice(7).split("?")[0];
      try {
        address = decodeURIComponent(address);
      } catch {
        continue;
      }
      if (address.trim().toLowerCase() === expected) {
        return { ok: true };
      }
    }
    return {
      ok: false,
      reason: `missing mailto: link matching the seller's email`,
    };
  }

  return { ok: false, reason: `unknown contact type: ${type}` };
}

async function listPhotos(photosDir) {
  try {
    const entries = await fsp.readdir(photosDir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return null;
  }
}

async function sizeExcludingPhotos(siteDir, errors) {
  let total = 0;
  const photosDir = path.join(siteDir, "photos");

  async function walk(current) {
    const entries = await fsp.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        errors.push(
          `symbolic links are not allowed in the site: ${path.relative(siteDir, full)}`,
        );
        continue;
      }
      if (entry.isDirectory()) {
        if (samePath(full, photosDir)) continue;
        await walk(full);
        continue;
      }
      if (entry.isFile()) {
        const stat = await fsp.lstat(full);
        total += stat.size;
      }
    }
  }

  try {
    const stat = await fsp.lstat(siteDir);
    if (stat.isDirectory()) await walk(siteDir);
  } catch {
    return total;
  }
  return total;
}

export async function validateSite(workDir, lead) {
  const errors = [];
  const root = path.resolve(workDir);
  const siteDir = path.join(root, "site");
  const photosDir = path.join(root, "photos");
  const sitePhotosDir = path.join(siteDir, "photos");
  const indexFile = path.join(siteDir, "index.html");
  const normalized = normalizeLead(lead);

  let html = null;
  try {
    const stat = await fsp.lstat(indexFile);
    if (!stat.isFile()) {
      errors.push("site/index.html is not a regular file");
    } else {
      html = await fsp.readFile(indexFile, "utf8");
    }
  } catch {
    errors.push("site/index.html does not exist");
  }

  const declaredPhotos = normalized.photos.filter(
    (name) => typeof name === "string" && name.trim() !== "",
  );
  const actualPhotos = await listPhotos(photosDir);

  if (actualPhotos === null && declaredPhotos.length > 0) {
    errors.push("work/photos directory is missing");
  }

  if (actualPhotos !== null) {
    for (const name of declaredPhotos) {
      if (!actualPhotos.includes(name)) {
        errors.push(`photo ${name} is listed in lead.json but missing from work/photos`);
      }
    }
  }

  const photosToCheck = actualPhotos ?? declaredPhotos;
  const referenced = html
    ? extractReferencedUrls(html)
        .map((url) => resolveLocalReference(url, siteDir))
        .filter(Boolean)
    : [];

  for (const name of photosToCheck) {
    const sitePhoto = path.join(sitePhotosDir, name);
    if (!(await pathExists(sitePhoto))) {
      errors.push(`photo ${name} is missing from site/photos/${name}`);
      continue;
    }
    if (
      html &&
      !referenced.some((reference) => samePath(reference, sitePhoto))
    ) {
      errors.push(`photo ${name} is not referenced by site/index.html`);
    }
  }

  if (html) {
    const contact = contactMatches(extractHrefs(html), normalized.answers);
    if (!contact.ok) errors.push(contact.reason);

    for (const src of extractScriptSources(html)) {
      if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(src)) {
        errors.push(`external script source is not allowed: ${src}`);
      }
    }

    const bytes = await sizeExcludingPhotos(siteDir, errors);
    if (bytes >= MAX_SITE_BYTES) {
      errors.push(
        `site files excluding photos are ${bytes} bytes; the limit is under ${MAX_SITE_BYTES} bytes`,
      );
    }
  }

  return { ok: errors.length === 0, errors };
}

async function cli() {
  const workDir = process.argv[2];
  if (!workDir) {
    console.error("Usage: node builder/validate.mjs <workDir>");
    process.exitCode = 2;
    return;
  }

  const root = path.resolve(workDir);
  let lead;
  try {
    lead = JSON.parse(await fsp.readFile(path.join(root, "lead.json"), "utf8"));
  } catch (error) {
    console.log(
      JSON.stringify(
        { ok: false, errors: [`cannot read lead.json: ${error.message}`] },
        null,
        2,
      ),
    );
    process.exitCode = 1;
    return;
  }

  const result = await validateSite(root, lead);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

const invokedDirectly =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (invokedDirectly) {
  cli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
