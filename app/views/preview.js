import {
  brand,
  contactTypeLabels,
  displayHighlight,
  esc,
  footer,
  formatPrice,
  ICON_LOCK,
  layout,
  propertyTypeLabels,
  timeOnMarketLabels,
} from "./shared.js";

function fact(value, label) {
  return `<div class="fact">
    <span class="fact-value">${esc(value)}</span>
    <span class="fact-label">${esc(label)}</span>
  </div>`;
}

export function previewPage(lead) {
  const a = lead.answers;
  const photos = lead.photos || [];
  const hero = photos[0];
  const extra = photos.slice(1, 4);
  const photoUrl = (name) => `/p/${encodeURIComponent(lead.id)}/photos/${encodeURIComponent(name)}`;
  const highlightList = (a.highlights || []).map(displayHighlight).filter(Boolean);
  const status = lead.status;

  let cta;
  if (status === "done") {
    cta = `<a class="btn btn-primary btn-wide" href="/s/${esc(lead.id)}/">Quero o meu site</a>
      <p class="cta-note">O seu site já está pronto. Abra-o e partilhe com quem procura casa.</p>`;
  } else if (status === "queued" || status === "building") {
    cta = `<a class="btn btn-primary btn-wide" href="/w/${esc(lead.id)}">Ver o progresso do meu site</a>
      <p class="cta-note">O seu site está a ser preparado. Pode acompanhar aqui.</p>`;
  } else if (status === "failed" && lead.attempts >= 3) {
    cta = `<p class="cta-note cta-note--warn">Não foi possível concluir o site desta vez. Tente novamente mais tarde.</p>
      <a class="text-link" href="/w/${esc(lead.id)}">Ver o estado do pedido</a>`;
  } else if (status === "failed") {
    cta = `<form action="/p/${esc(lead.id)}/build" method="post">
        <button type="submit" class="btn btn-primary btn-wide">Tentar novamente</button>
      </form>
      <p class="cta-note">É gratuito durante o teste. Sem compromisso.</p>`;
  } else {
    cta = `<form action="/p/${esc(lead.id)}/build" method="post">
        <button type="submit" class="btn btn-primary btn-wide">Quero o meu site</button>
      </form>
      <p class="cta-note">É gratuito durante o teste. Sem compromisso.</p>`;
  }

  const body = `<div class="preview">
    <section class="preview-hero">
      ${
        hero
          ? `<img class="preview-hero-img" src="${esc(photoUrl(hero))}" alt="Fotografia principal do imóvel em ${esc(a.location)}">`
          : `<div class="preview-hero-img preview-hero-img--empty"></div>`
      }
      <div class="preview-hero-shade" aria-hidden="true"></div>
      <header class="preview-topbar container">
        ${brand("/")}
        <span class="pill pill--light">Pré-visualização</span>
      </header>
      <div class="preview-hero-copy container">
        <p class="preview-type">${esc(propertyTypeLabels[a.propertyType] || "Imóvel")} · ${esc(a.location)}</p>
        <h1 class="preview-price">${esc(formatPrice(a.price))}</h1>
        <p class="preview-sub">${esc(a.bedrooms)} quartos · ${esc(a.bathrooms)} casas de banho · ${esc(a.areaM2)} m²</p>
      </div>
    </section>

    <main class="preview-body container">
      <section class="facts" aria-label="Detalhes principais">
        ${fact(`${a.bedrooms}`, "Quartos")}
        ${fact(`${a.bathrooms}`, "Casas de banho")}
        ${fact(`${a.areaM2} m²`, "Área")}
        ${fact(propertyTypeLabels[a.propertyType] || "Imóvel", "Tipo")}
      </section>

      ${
        extra.length
          ? `<section class="preview-gallery" aria-label="Mais fotografias">
              ${extra
                .map(
                  (name, i) =>
                    `<figure><img src="${esc(photoUrl(name))}" alt="Fotografia ${i + 2} de ${photos.length} do imóvel" loading="lazy"></figure>`
                )
                .join("")}
            </section>`
          : ""
      }

      ${
        highlightList.length
          ? `<section class="preview-highlights" aria-label="Destaques">
              <h2>O que distingue esta casa</h2>
              <ul class="highlight-list">
                ${highlightList.map((h) => `<li>${esc(h)}</li>`).join("")}
              </ul>
            </section>`
          : ""
      }

      <section class="locked" aria-label="Conteúdo bloqueado">
        <div class="locked-blur" aria-hidden="true">
          <p class="fake-line fake-line--lg"></p>
          <p class="fake-line"></p>
          <p class="fake-line"></p>
          <p class="fake-line fake-line--sm"></p>
          <div class="fake-grid"><span></span><span></span><span></span></div>
        </div>
        <div class="locked-panel">
          <span class="locked-icon">${ICON_LOCK}</span>
          <h2>O site completo acrescenta</h2>
          <ul class="locked-list">
            <li>Galeria completa, com todas as fotografias</li>
            <li>Descrição profissional do imóvel</li>
            <li>Mapa da localização</li>
            <li>Botão de contacto direto para si</li>
          </ul>
          <p class="locked-note">A pré-visualização mostra apenas o início da página.</p>
        </div>
      </section>

      <section class="preview-cta">
        <p class="eyebrow">Pronto para avançar?</p>
        <h2>Receba o site completo do seu imóvel.</h2>
        <p class="lede">Criamos uma página bonita, rápida e pronta a partilhar com quem procura casa.</p>
        ${cta}
      </section>

      <p class="preview-meta">Preço pedido ${esc(formatPrice(a.price))} · ${esc(timeOnMarketLabels[a.timeOnMarket] || "")} · Contacto por ${esc(
        (contactTypeLabels[a.contactType] || "mensagem").toLowerCase()
      )}</p>
    </main>

    ${footer()}
  </div>`;

  return layout({
    title: `Pré-visualização · ${a.location} · Casas`,
    description: `Pré-visualização do site do imóvel em ${a.location}.`,
    bodyClass: "page-preview",
    body,
  });
}
