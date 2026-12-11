import { brand, esc, footer, layout } from "./shared.js";

const waitSteps = [
  "A analisar as fotografias…",
  "A escrever a descrição…",
  "A desenhar a página…",
  "A verificar no telemóvel…",
];

export function waitingPage(lead) {
  const id = lead.id;
  const status = lead.status;
  const startedAt = lead.statusUpdatedAt || lead.createdAt;

  let content;

  if (status === "failed") {
    const canRetry = lead.attempts < 3;
    content = `<main class="waiting-shell">
      <div class="waiting-card waiting-card--failed">
        <span class="waiting-badge waiting-badge--warn" aria-hidden="true">!</span>
        <p class="eyebrow">Não foi possível desta vez</p>
        <h1>Pedimos desculpa.</h1>
        <p class="lede">Não conseguimos concluir o seu site agora. As suas respostas e fotografias estão guardadas.</p>
        ${
          canRetry
            ? `<form action="/p/${esc(id)}/build" method="post">
                <button type="submit" class="btn btn-primary btn-wide">Tentar de novo</button>
              </form>
              <p class="waiting-note">Tentativa ${esc(lead.attempts)} de 3.</p>`
            : `<p class="waiting-note">Já tentámos três vezes. Tente novamente mais tarde.</p>`
        }
        <a class="text-link" href="/p/${esc(id)}">Voltar à pré-visualização</a>
      </div>
      ${footer()}
    </main>`;
  } else if (status === "done") {
    content = `<main class="waiting-shell">
      <div class="waiting-card waiting-card--done" data-id="${esc(id)}" data-status="done">
        <span class="waiting-badge waiting-badge--done" aria-hidden="true">✓</span>
        <p class="eyebrow">Tudo pronto</p>
        <h1>O seu site está pronto.</h1>
        <p class="lede">Pode abri-lo e partilhá-lo com quem procura casa.</p>
        <a class="btn btn-primary btn-wide" href="/s/${esc(id)}/">Abrir o meu site</a>
      </div>
      ${footer()}
    </main>`;
  } else {
    content = `<main class="waiting-shell">
      <div class="waiting-card" id="waiting" data-id="${esc(id)}" data-status="${esc(status)}" data-started-at="${esc(startedAt)}">
        <div class="waiting-orbit" aria-hidden="true"><span></span></div>
        <p class="eyebrow">A construir o seu site</p>
        <h1>Falta pouco.</h1>
        <p class="waiting-step" id="waiting-step" aria-live="polite">${waitSteps[0]}</p>
        <div class="waiting-dots" aria-hidden="true">
          ${waitSteps.map((_, i) => `<span class="waiting-dot${i === 0 ? " is-active" : ""}"></span>`).join("")}
        </div>
        <p class="waiting-time">Tempo decorrido <strong id="elapsed">00:00</strong></p>
        <p class="waiting-note">Costuma demorar cerca de 15 segundos. Pode manter esta página aberta ou guardá-la nos favoritos.</p>
        <a class="text-link" href="/p/${esc(id)}">Ver a pré-visualização</a>
      </div>
      ${footer()}
    </main>`;
  }

  return layout({
    title: status === "failed" ? "Pedido interrompido · Casas" : status === "done" ? "Site pronto · Casas" : "A preparar o seu site · Casas",
    description: "Acompanhe a construção do site do seu imóvel.",
    bodyClass: "page-waiting",
    scripts: ["/public/waiting.js"],
    body: `<div class="waiting-page">
      <header class="topbar topbar--center container">
        ${brand()}
      </header>
      ${content}
    </div>`,
  });
}
