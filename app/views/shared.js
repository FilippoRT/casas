export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatNumber(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return "0";
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatPrice(value) {
  return `${formatNumber(value)} €`;
}

export const propertyTypeLabels = {
  apartamento: "Apartamento",
  moradia: "Moradia",
  outro: "Outro tipo de imóvel",
};

export const timeOnMarketLabels = {
  "ainda-nao": "Ainda não está no mercado",
  "menos-1-mes": "Há menos de 1 mês",
  "1-3-meses": "Há 1 a 3 meses",
  "3-6-meses": "Há 3 a 6 meses",
  "mais-6-meses": "Há mais de 6 meses",
};

export const contactTypeLabels = {
  whatsapp: "WhatsApp",
  telefone: "Telemóvel",
  email: "Email",
};

export function displayHighlight(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const ICON_LOCK = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4" stroke="currentColor" stroke-width="1.7"/><path d="M8.4 10.5V7.8a3.6 3.6 0 0 1 7.2 0v2.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15.3" r="1.3" fill="currentColor"/></svg>`;

export { ICON_LOCK };

export function brand(href = "/") {
  return `<a class="brand" href="${esc(href)}" aria-label="Casas — página inicial">Casas<span aria-hidden="true">.</span></a>`;
}

export function layout({ title, description = "Crie o site do seu imóvel em minutos.", body, bodyClass = "", scripts = [] }) {
  const scriptTags = scripts
    .map((src) => `<script src="${esc(src)}" defer></script>`)
    .join("\n    ");
  return `<!doctype html>
<html lang="pt-PT">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f0e8">
    <meta name="description" content="${esc(description)}">
    <title>${esc(title)}</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231f5c4a'/%3E%3Cpath d='M8 16.5 16 9l8 7.5V24a1 1 0 0 1-1 1h-5v-6h-4v6H9a1 1 0 0 1-1-1z' fill='%23f5f0e8'/%3E%3C/svg%3E">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/public/styles.css">
  </head>
  <body class="${esc(bodyClass)}">
    ${body}
    ${scriptTags}
  </body>
</html>`;
}

export function footer() {
  return `<footer class="site-footer">
      <span class="brand brand--small">Casas<span aria-hidden="true">.</span></span>
      <p>Durante o teste, os sites são gratuitos. Sem compromisso.</p>
    </footer>`;
}

export function errorPage({ status = 500, title = "Ocorreu um erro", message }) {
  return layout({
    title: `${title} · Casas`,
    bodyClass: "page-error",
    body: `<main class="error-shell">
      <div class="error-card">
        <p class="eyebrow">Casas</p>
        <h1>${esc(title)}</h1>
        <p class="lede">${esc(message || "Não foi possível concluir o pedido. Tente novamente.")}</p>
        <a class="btn btn-primary" href="/quiz">Voltar ao questionário</a>
        <a class="text-link" href="/">Ir para a página inicial</a>
      </div>
      <p class="error-code">Erro ${esc(status)}</p>
    </main>`,
  });
}
