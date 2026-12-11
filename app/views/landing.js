import { brand, footer, layout } from "./shared.js";

const benefits = [
  {
    n: "01",
    title: "Fotografias valorizadas",
    text: "As suas imagens são tratadas e organizadas numa galeria que dá vontade de ver mais.",
    icon: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.6" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.9" stroke="currentColor" stroke-width="1.6"/><path d="m5.4 17.2 4.3-4.2 3.2 3 2.4-2.2 3.4 3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    n: "02",
    title: "Descrição profissional",
    text: "Um texto honesto e acolhedor, escrito a partir do que nos conta e mostra sobre a casa.",
    icon: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><path d="M5 5.5h14M5 10h14M5 14.5h9M5 19h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  },
  {
    n: "03",
    title: "Contacto direto",
    text: "Um botão sempre à mão que liga o comprador a você, sem intermediários.",
    icon: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"><path d="M6.2 4.5h2.1c.6 0 1.1.4 1.2 1l.5 2.6c.1.5-.1 1-.6 1.2l-1.3.7a11.6 11.6 0 0 0 5.9 5.9l.7-1.3c.2-.5.7-.7 1.2-.6l2.6.5c.6.1 1 .6 1 1.2v2.1c0 1.2-1 2.2-2.2 2.1C10.9 21.2 3 13.2 4.1 6.7c.1-1.2 1-2.2 2.1-2.2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  },
];

export function landingPage() {
  return layout({
    title: "Casas — um site à altura do seu imóvel",
    description: "Responda a algumas perguntas e receba um site profissional para vender o seu imóvel. Gratuito durante o teste.",
    bodyClass: "page-landing",
    body: `<div class="landing">
      <header class="topbar container">
        ${brand()}
        <span class="pill">Demonstração</span>
      </header>

      <main class="container hero">
        <div class="hero-copy">
          <p class="eyebrow">Sites para vender casas</p>
          <h1>A sua casa merece<br> um site à altura.</h1>
          <p class="lede">Responda a algumas perguntas, junte as suas fotografias e receba uma página profissional, pronta a partilhar. Durante o teste, é gratuita.</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="/quiz">Criar o site do meu imóvel</a>
            <span class="hero-note">Leva poucos minutos. Sem pagamentos.</span>
          </div>
        </div>

        <div class="hero-art" aria-hidden="true">
          <div class="arch">
            <div class="arch-inner">
              <span class="arch-word">casa</span>
              <span class="arch-meta">à sua medida</span>
            </div>
          </div>
          <div class="float-card float-card--price">
            <span class="float-label">Preço pedido</span>
            <strong>350 000 €</strong>
          </div>
          <div class="float-card float-card--tag">
            <span class="dot"></span> Vista mar
          </div>
        </div>
      </main>

      <section class="container benefits" aria-label="Vantagens">
        ${benefits
          .map(
            (b) => `<article class="benefit">
              <span class="benefit-icon">${b.icon}</span>
              <span class="benefit-n">${b.n}</span>
              <h2>${b.title}</h2>
              <p>${b.text}</p>
            </article>`
          )
          .join("")}
      </section>

      ${footer()}
    </div>`,
  });
}
