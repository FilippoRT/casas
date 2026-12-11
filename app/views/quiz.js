import { brand, layout } from "./shared.js";

const steps = [
  { key: "tipo", title: "Tipo de imóvel" },
  { key: "localizacao", title: "Localização" },
  { key: "preco", title: "Preço pedido" },
  { key: "detalhes", title: "Quartos e áreas" },
  { key: "destaques", title: "Destaques" },
  { key: "mercado", title: "Tempo no mercado" },
  { key: "fotos", title: "Fotografias" },
  { key: "contacto", title: "Contacto" },
];

const propertyTypes = [
  { value: "apartamento", title: "Apartamento", text: "Andar, duplex ou penthouse." },
  { value: "moradia", title: "Moradia", text: "Casa, geminada ou isolada." },
  { value: "outro", title: "Outro", text: "Terreno, quinta ou espaço singular." },
];

const highlights = [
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
];

const marketOptions = [
  { value: "ainda-nao", title: "Ainda não está no mercado" },
  { value: "menos-1-mes", title: "Há menos de 1 mês" },
  { value: "1-3-meses", title: "Há 1 a 3 meses" },
  { value: "3-6-meses", title: "Há 3 a 6 meses" },
  { value: "mais-6-meses", title: "Há mais de 6 meses" },
];

function radioChoice({ name, value, title, text, type = "radio" }) {
  return `<label class="choice">
    <input type="${type}" name="${name}" value="${value}">
    <span class="choice-body">
      <span class="choice-mark" aria-hidden="true"></span>
      <span class="choice-text">
        <span class="choice-title">${title}</span>
        ${text ? `<span class="choice-desc">${text}</span>` : ""}
      </span>
    </span>
  </label>`;
}

function stepShell(index, title, content) {
  return `<section class="step" data-step="${index}" aria-labelledby="step-title-${index}">
    <div class="step-head">
      <p class="step-kicker">Passo ${index + 1} de ${steps.length}</p>
      <h2 id="step-title-${index}">${title}</h2>
    </div>
    ${content}
    <p class="step-error" data-error="${index}" role="alert"></p>
  </section>`;
}

export function quizPage() {
  const body = `<div class="quiz-page">
    <header class="topbar container">
      ${brand()}
      <span class="pill">Gratuito durante o teste</span>
    </header>

    <main class="quiz-shell">
      <div class="quiz-progress" aria-hidden="true">
        <div class="progress-track"><span id="progress-fill"></span></div>
        <div class="progress-meta">
          <span id="progress-label">Passo 1 de ${steps.length}</span>
          <span id="progress-title">${steps[0].title}</span>
        </div>
      </div>

      <form id="quiz-form" class="quiz-form" action="/api/leads" method="post" enctype="multipart/form-data" novalidate>
        ${stepShell(
          0,
          "Que tipo de imóvel vai vender?",
          `<div class="choice-grid choice-grid--3">
            ${propertyTypes
              .map((p) => radioChoice({ name: "propertyType", value: p.value, title: p.title, text: p.text }))
              .join("")}
          </div>`
        )}

        ${stepShell(
          1,
          "Onde fica o imóvel?",
          `<div class="field-grid">
            <label class="field">
              <span>Localidade</span>
              <input type="text" name="localidade" autocomplete="address-level2" placeholder="Ex.: Cascais" maxlength="120" required>
            </label>
            <label class="field">
              <span>Zona ou freguesia <em>(opcional)</em></span>
              <input type="text" name="zona" autocomplete="address-level3" placeholder="Ex.: Estoril" maxlength="120">
            </label>
          </div>`
        )}

        ${stepShell(
          2,
          "Qual é o preço pedido?",
          `<label class="field field--price">
            <span>Preço em euros</span>
            <span class="price-input">
              <input type="number" name="price" inputmode="numeric" min="1" step="1000" placeholder="450000" required>
              <span class="price-suffix">€</span>
            </span>
            <span class="field-hint">Indique um valor aproximado. Pode ajustar mais tarde.</span>
          </label>`
        )}

        ${stepShell(
          3,
          "Conte-nos sobre os espaços.",
          `<div class="field-grid field-grid--3">
            <label class="field">
              <span>Quartos</span>
              <input type="number" name="bedrooms" inputmode="numeric" min="0" max="40" step="1" placeholder="3" required>
            </label>
            <label class="field">
              <span>Casas de banho</span>
              <input type="number" name="bathrooms" inputmode="numeric" min="0" max="40" step="1" placeholder="2" required>
            </label>
            <label class="field">
              <span>Área (m²)</span>
              <input type="number" name="areaM2" inputmode="numeric" min="1" max="100000" step="1" placeholder="120" required>
            </label>
          </div>`
        )}

        ${stepShell(
          4,
          "O que torna esta casa especial?",
          `<p class="step-lede">Escolha os destaques que se aplicam. Pode escolher vários.</p>
          <div class="chips" role="group" aria-label="Destaques do imóvel">
            ${highlights
              .map(
                (h) => `<label class="chip">
                  <input type="checkbox" name="highlights" value="${h}">
                  <span>${h.charAt(0).toUpperCase() + h.slice(1)}</span>
                </label>`
              )
              .join("")}
          </div>
          <label class="field field--textarea">
            <span>Quer acrescentar algo? <em>(opcional)</em></span>
            <textarea name="description" rows="4" maxlength="1000" placeholder="Ex.: a cozinha foi renovada em 2023 e a sala tem muita luz durante todo o dia."></textarea>
            <span class="field-hint"><span id="desc-count">0</span>/1000 caracteres</span>
          </label>`
        )}

        ${stepShell(
          5,
          "Há quanto tempo está no mercado?",
          `<div class="choice-grid choice-grid--2">
            ${marketOptions
              .map((m) => radioChoice({ name: "timeOnMarket", value: m.value, title: m.title }))
              .join("")}
          </div>`
        )}

        ${stepShell(
          6,
          "Mostre-nos a casa.",
          `<div class="photo-drop">
            <input type="file" id="photos" name="photos" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple required>
            <label for="photos" class="photo-drop-label">
              <span class="photo-drop-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none"><path d="M12 16V5m0 0L8 9m4-4 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 14.5v3A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5v-3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
              </span>
              <span class="photo-drop-title">Adicionar fotografias</span>
              <span class="photo-drop-hint">De 1 a 10 imagens · JPEG, PNG, WebP ou HEIC · até 15 MB cada</span>
            </label>
          </div>
          <div class="photo-grid" id="photo-grid"></div>
          <p class="photo-count" id="photo-count">Ainda não escolheu fotografias.</p>`
        )}

        ${stepShell(
          7,
          "Como prefere ser contactado?",
          `<div class="field-grid">
            <label class="field">
              <span>O seu nome</span>
              <input type="text" name="sellerName" autocomplete="name" placeholder="Ex.: Ana Silva" maxlength="120" required>
            </label>
          </div>
          <div class="choice-grid choice-grid--3 contact-types" role="radiogroup" aria-label="Tipo de contacto">
            ${radioChoice({ name: "contactType", value: "whatsapp", title: "WhatsApp", text: "Resposta rápida" })}
            ${radioChoice({ name: "contactType", value: "telefone", title: "Telemóvel", text: "Chamada direta" })}
            ${radioChoice({ name: "contactType", value: "email", title: "Email", text: "Com texto" })}
          </div>
          <label class="field" id="contact-value-field">
            <span id="contact-value-label">Número de WhatsApp</span>
            <input type="tel" id="contact-value" name="contactValue" inputmode="tel" autocomplete="tel" placeholder="+351 912 345 678" maxlength="200" required>
            <span class="field-hint">Inclua o indicativo do país, por exemplo +351.</span>
          </label>`
        )}

        <div class="quiz-actions">
          <button type="button" class="btn btn-ghost" id="btn-back">Voltar</button>
          <button type="button" class="btn btn-primary" id="btn-next">Continuar</button>
          <button type="submit" class="btn btn-primary" id="btn-submit" hidden>Ver a minha pré-visualização</button>
        </div>
      </form>
    </main>

    <div class="submit-overlay" id="submit-overlay" hidden>
      <div class="submit-card" role="status" aria-live="polite">
        <span class="spinner" aria-hidden="true"></span>
        <p class="submit-title">A preparar a sua pré-visualização…</p>
        <p class="submit-text">Estamos a tratar das fotografias. Demora apenas alguns instantes.</p>
      </div>
    </div>
  </div>`;

  return layout({
    title: "O questionário · Casas",
    description: "Responda a oito perguntas e veja a pré-visualização do site do seu imóvel.",
    bodyClass: "page-quiz",
    scripts: ["/public/quiz.js"],
    body,
  });
}
