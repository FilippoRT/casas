// Classico: editorial paper, serif display, photographs set like a magazine feature.
import { esc, head, ctaLink, photoButton, stickyBar, footerLine, scripts } from "./shared.js";

const FONTS =
  "family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Instrument+Sans:wght@400;500;600";

const css = (ctx) => `
:root{--paper:#f5f1ea;--paper-2:#ebe5da;--ink:#1d1b18;--muted:#5a544b;--rule:rgba(29,27,24,.16);--accent:${ctx.accent};
--serif:"Cormorant Garamond",Georgia,"Times New Roman",serif;--sans:"Instrument Sans",system-ui,-apple-system,"Segoe UI",sans-serif}
body{background:var(--paper);color:var(--ink);font:400 1rem/1.65 var(--sans)}
::selection{background:var(--accent);color:#fff}
.wrap{width:min(1120px,100% - 40px);margin-inline:auto}

.top{position:absolute;inset:0 0 auto;z-index:5;display:flex;justify-content:space-between;align-items:center;padding:16px 20px;color:#fff;font-size:.9rem;font-weight:500}
.top a{text-decoration:none;border-bottom:1px solid rgba(255,255,255,.55);padding-bottom:2px}
.hero{position:relative;height:min(78svh,820px);min-height:420px;overflow:hidden;background:#2a2723}
.hero img{width:100%;height:100%;object-fit:cover}
.hero::after{content:"";position:absolute;inset:0 0 auto;height:120px;background:linear-gradient(rgba(0,0,0,.45),transparent);pointer-events:none}

.title{position:relative;z-index:2;margin-top:-72px}
.title-card{background:var(--paper);padding:28px 22px 8px;max-width:820px}
h1{font:500 clamp(2.5rem,9.5vw,5.2rem)/.98 var(--serif);letter-spacing:-.02em}
.meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;margin-top:18px}
.price{font:600 clamp(1.9rem,6vw,2.6rem)/1 var(--serif)}
.where{color:var(--muted);font-size:1rem}
.intro{font:italic 500 clamp(1.35rem,4.2vw,1.75rem)/1.35 var(--serif);color:#2f2b26;max-width:34ch;margin:26px 0 0}
.title .cta{margin-top:28px}

.facts{display:grid;grid-template-columns:repeat(3,1fr);margin:56px 0 0;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}
.facts div{padding:18px 4px 16px;text-align:center}
.facts div+div{border-left:1px solid var(--rule)}
.facts dt{font-size:.82rem;color:var(--muted);margin-top:2px}
.facts dd{margin:0;font:600 clamp(1.6rem,5vw,2.2rem)/1.1 var(--serif)}
.facts div{display:flex;flex-direction:column-reverse}
.market{margin:14px 0 0;color:var(--muted);font-size:.9rem;text-align:center}

section{padding-block:clamp(64px,10vw,120px) 0}
h2{font:500 clamp(2rem,6vw,3rem)/1.05 var(--serif);letter-spacing:-.01em;margin-bottom:24px}
.about{display:grid;gap:8px}
.about .body p{margin:0 0 1.1em;max-width:66ch;font-size:1.06rem}
.about .body p:first-child::first-letter{float:left;font:600 4.2em/.8 var(--serif);padding:.06em .1em 0 0;color:var(--accent)}
@media (min-width:900px){.about{grid-template-columns:1fr 1.6fr;gap:48px}}

.marks{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:10px 28px}
.marks li{font:500 clamp(1.3rem,4vw,1.6rem)/1.3 var(--serif);display:flex;align-items:center;gap:12px}
.marks li::before{content:"";width:7px;height:7px;background:var(--accent);transform:rotate(45deg);flex:none}

.gallery{display:grid;gap:14px;grid-template-columns:1fr}
.gallery figure{margin:0}
.gallery .photo-btn{aspect-ratio:4/3;overflow:hidden;background:var(--paper-2)}
.gallery figcaption{font:italic 500 1.05rem/1.4 var(--serif);color:var(--muted);padding-top:8px}
@media (min-width:760px){
  .gallery{grid-template-columns:1fr 1fr;gap:28px 24px}
  .gallery figure:nth-child(3n+1){grid-column:1/-1}
  .gallery figure:nth-child(3n+1) .photo-btn{aspect-ratio:16/9}
  .gallery .photo-btn{aspect-ratio:4/5}
}

.place p{color:var(--muted);margin:-8px 0 20px}
.map-frame{border:1px solid var(--rule);filter:saturate(.75)}

.contact{text-align:center;padding-bottom:clamp(64px,10vw,120px)}
.contact h2{font-size:clamp(2.4rem,8vw,4rem)}
.contact p{max-width:44ch;margin:0 auto 26px;color:var(--muted);font-size:1.06rem}
.contact .direct{margin-top:16px;font-size:.95rem}
footer{border-top:1px solid var(--rule);padding:22px 0 28px;color:var(--muted);font-size:.88rem}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between}
.sticky{background:rgba(245,241,234,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--rule)}
.sticky .sticky-price{font-family:var(--serif);font-size:1.35rem}
.sticky .sticky-price small{font-family:var(--sans)}
@media (min-width:900px){.sticky{border:1px solid var(--rule);box-shadow:0 12px 32px rgba(29,27,24,.12)}
  .title-card{padding:40px 44px 8px}.title{margin-top:-120px}}
`;

export function render(ctx) {
  const gallery = ctx.photos
    .map(
      (p) => `<figure>${photoButton(p, { sizes: "(min-width:760px) 50vw, 100vw" })}${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>`
    )
    .join("\n");
  return `${head(ctx, { fonts: FONTS, css: css(ctx), themeColor: "#f5f1ea" })}
<body>
<header class="top"><span>${esc(ctx.location)}</span><a href="#contacto">Contacto</a></header>
<div class="hero" data-hero><img class="hero-img" src="${esc(ctx.hero.src)}" alt="${esc(ctx.hero.alt)}" fetchpriority="high"></div>
<main>
  <div class="wrap title">
    <div class="title-card">
      <h1>${esc(ctx.headline)}</h1>
      <div class="meta"><span class="price num">${esc(ctx.price)}</span><span class="where">${esc(ctx.typeLabel)} · ${esc(ctx.location)}</span></div>
      ${ctx.intro ? `<p class="intro">${esc(ctx.intro)}</p>` : ""}
      ${ctaLink(ctx)}
    </div>
    <dl class="facts num">${ctx.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("")}</dl>
    ${ctx.market ? `<p class="market">No mercado: ${esc(ctx.market.toLowerCase())}</p>` : ""}
  </div>

  <section class="wrap about" aria-labelledby="sobre">
    <h2 id="sobre">Sobre a casa</h2>
    <div class="body">${ctx.description.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
  </section>

  ${ctx.highlights.length ? `<section class="wrap" aria-labelledby="destaques"><h2 id="destaques">O que a distingue</h2><ul class="marks">${ctx.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>` : ""}

  <section class="wrap" id="fotografias" aria-labelledby="fotos"><h2 id="fotos">Fotografias</h2><div class="gallery">${gallery}</div></section>

  <section class="wrap place" aria-labelledby="local"><h2 id="local">Localização</h2><p>${esc(ctx.location)}</p>
    <div class="map-frame"><iframe src="${esc(ctx.mapSrc)}" title="Mapa: ${esc(ctx.location)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>

  <section class="wrap contact" id="contacto" aria-labelledby="visita">
    <h2 id="visita">Marque uma visita.</h2>
    <p>Fale diretamente com ${ctx.sellerFirst ? esc(ctx.sellerFirst) : "o vendedor"} para tirar dúvidas ou combinar um dia para conhecer a casa.</p>
    ${ctaLink(ctx)}
    ${ctx.contact.display ? `<p class="direct num">${esc(ctx.contact.channel)}: ${esc(ctx.contact.display)}</p>` : ""}
  </section>
</main>
<footer><div class="wrap"><span>${footerLine(ctx)}</span><span>${esc(ctx.typeLabel)} · ${esc(ctx.location)}</span></div></footer>
${stickyBar(ctx)}
${scripts(ctx)}
</body>
</html>`;
}
