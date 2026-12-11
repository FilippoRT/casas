// renderSite({ lead, content, baseUrl }) -> full HTML for a seller's house site.
// Templates are designed by hand; the backend only supplies lead + content.json.
import { buildContext } from "./shared.js";
import { render as classico } from "./classico.js";
import { render as moderno } from "./moderno.js";
import { render as natural } from "./natural.js";

const TEMPLATES = { classico, moderno, natural };

export function renderSite({ lead, content, baseUrl }) {
  const render = TEMPLATES[content.template] || classico;
  return render(buildContext({ lead, content, baseUrl }));
}

export const TEMPLATE_NAMES = Object.keys(TEMPLATES);
