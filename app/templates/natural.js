// Natural: warm oat and clay, soft serif, an arched window onto the house.
import { esc, head, ctaLink, photoButton, stickyBar, footerLine, scripts } from "./shared.js";

const FONTS = "family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Figtree:wght@400;500;600";

const css = (ctx) => `
:root{--oat:#efe8dc;--oat-2:#e5dccd;--card:#f7f2ea;--ink:#2a251f;--muted:#655b4f;--rule:rgba(42,37,31,.14);--accent:${ctx.accent};
--serif:"Fraunces",Georgia,serif;--sans:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}
body{background:var(--oat);color:var(--ink);font:400 1.02rem/1.7 var(--sans)}
::selection{background:var(--accent);color:#fff}
.wrap{width:min(1120px,100% - 40px);margin-inline:auto}

.top{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;font-size:.9rem;font-weight:500;color:var(--muted)}
.top a{color:var(--ink);text-decoration-thickness:1px;text-underline-offset:4px}
.hero{display:grid;gap:28px;padding:12px 0 8px}
h1{font:600 clamp(2.4rem,9vw,4.6rem)/1.02 var(--serif);font-optical-sizing:auto;letter-spacing:-.02em}
.price{font:400 clamp(1.7rem,5.5vw,2.4rem)/1 var(--serif);margin:18px 0 6px}
.where{color:var(--muted);margin:0}
.intro{font-size:1.15rem;max-width:40ch;margin:20px 0 26px}
.arch{border-radius:999px 999px 18px 18px;overflow:hidden;aspect-ratio:4/5;background:var(--oat-2);box-shadow:0 30px 60px -30px rgba(42,37,31,.45)}
.arch img{width:100%;height:100%;object-fit:cover}
@media (min-width:900px){
  .hero{grid-template-columns:1.05fr .95fr;align-items:center;gap:64px;min-height:calc(100svh - 70px);padding:0 0 40px}
  .arch{aspect-ratio:auto;height:min(78svh,760px)}
}

.facts{font:400 clamp(1.2rem,4vw,1.6rem)/1.5 var(--serif);text-align:center;padding:30px 0;margin-top:48px;border-block:1px solid var(--rule);display:flex;flex-wrap:wrap;justify-content:center;column-gap:.2em}
.facts>span{white-space:nowrap}
.facts .dot{color:var(--accent);padding:0 .45em}
.market{display:block;flex-basis:100%;font:500 .9rem/1.4 var(--sans);color:var(--muted);margin-top:10px}

section{padding-top:clamp(64px,10vw,120px)}
h2{font:600 clamp(1.9rem,5.6vw,2.8rem)/1.1 var(--serif);letter-spacing:-.01em;margin-bottom:22px}
.about{max-width:680px;margin-inline:auto}
.about p{margin:0 0 1.15em}
.about p:first-of-type{font-size:1.18rem}

.chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:10px}
.chips li{background:var(--card);border:1px solid var(--rule);border-radius:999px;padding:10px 18px;font-weight:500}
.center{text-align:center}.center .chips{justify-content:center}

.gallery{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gallery figure{margin:0}
.gallery .photo-btn{aspect-ratio:1;border-radius:14px;overflow:hidden;background:var(--oat-2)}
.gallery figure:first-child{grid-column:1/-1}
.gallery figure:first-child .photo-btn{aspect-ratio:3/2}
.gallery figcaption{font-size:.85rem;color:var(--muted);padding:8px 4px 0}
@media (min-width:800px){
  .gallery{grid-template-columns:repeat(3,1fr);gap:18px}
  .gallery figure:first-child{grid-column:span 2;grid-row:span 2}
  .gallery figure:first-child .photo-btn{aspect-ratio:auto;height:calc(100% - 30px)}
}

.place p{color:var(--muted);margin:-6px 0 20px}
.map-frame{border-radius:14px;border:1px solid var(--rule)}

.contact{padding-bottom:clamp(64px,10vw,120px)}
.contact-card{background:var(--card);border-radius:16px;padding:clamp(32px,7vw,72px) clamp(22px,6vw,64px);text-align:center;border:1px solid var(--rule)}
.contact-card p{color:var(--muted);max-width:42ch;margin:0 auto 26px}
.contact-card .direct{margin:18px auto 0;color:var(--ink)}
footer{padding:22px 0 30px;color:var(--muted);font-size:.88rem;border-top:1px solid var(--rule)}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between}
.sticky{background:rgba(247,242,234,.95);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid var(--rule)}
.sticky .sticky-price{font-family:var(--serif);font-size:1.25rem;font-weight:600}
.sticky .sticky-price small{font-family:var(--sans)}
@media (min-width:900px){.sticky{border:1px solid var(--rule);box-shadow:0 14px 34px rgba(42,37,31,.16)}}
`;

export function render(ctx) {
  const gallery = ctx.photos
    .map(
      (p, i) => `<figure>${photoButton(p, { sizes: i === 0 ? "(min-width:800px) 66vw, 100vw" : "(min-width:800px) 33vw, 50vw" })}${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>`
    )
    .join("\n");
  const factLine = [ctx.typeLabel, ...ctx.facts.map((f) => f.long)]
    .map((t) => `<span>${esc(t)}</span>`)
    .join('<span class="dot" aria-hidden="true">·</span>');
  return `${head(ctx, { fonts: FONTS, css: css(ctx), themeColor: "#efe8dc" })}
<body>
<header class="top"><span>${esc(ctx.location)}</span><a href="#contacto">Contacto</a></header>
<main>
  <div class="wrap hero" data-hero>
    <div>
      <h1>${esc(ctx.headline)}</h1>
      <p class="price num">${esc(ctx.price)}</p>
      <p class="where">${esc(ctx.typeLabel)} em ${esc(ctx.location)}</p>
      ${ctx.intro ? `<p class="intro">${esc(ctx.intro)}</p>` : ""}
      ${ctaLink(ctx)}
    </div>
    <div class="arch"><img class="hero-img" src="${esc(ctx.hero.src)}" alt="${esc(ctx.hero.alt)}" fetchpriority="high"></div>
  </div>

  <div class="wrap"><p class="facts num">${factLine}${ctx.market ? `<span class="market">No mercado: ${esc(ctx.market.toLowerCase())}</span>` : ""}</p></div>

  <section class="wrap" aria-labelledby="sobre"><div class="about"><h2 id="sobre">A casa</h2>${ctx.description.map((p) => `<p>${esc(p)}</p>`).join("")}</div></section>

  ${ctx.highlights.length ? `<section class="wrap center" aria-labelledby="destaques"><h2 id="destaques">O que vai gostar</h2><ul class="chips">${ctx.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>` : ""}

  <section class="wrap" id="fotografias" aria-labelledby="fotos"><h2 id="fotos">Fotografias</h2><div class="gallery">${gallery}</div></section>

  <section class="wrap place" aria-labelledby="local"><h2 id="local">Onde fica</h2><p>${esc(ctx.location)}</p>
    <div class="map-frame"><iframe src="${esc(ctx.mapSrc)}" title="Mapa: ${esc(ctx.location)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>

  <section class="wrap contact" id="contacto" aria-labelledby="visita">
    <div class="contact-card">
      <h2 id="visita">Venha conhecer a casa</h2>
      <p>Fale diretamente com ${ctx.sellerFirst ? esc(ctx.sellerFirst) : "o vendedor"} para tirar dúvidas ou marcar uma visita.</p>
      ${ctaLink(ctx)}
      ${ctx.contact.display ? `<p class="direct num">${esc(ctx.contact.channel)}: ${esc(ctx.contact.display)}</p>` : ""}
    </div>
  </section>
</main>
<footer><div class="wrap"><span>${footerLine(ctx)}</span><span>${esc(ctx.typeLabel)} · ${esc(ctx.location)}</span></div></footer>
${stickyBar(ctx)}
${scripts(ctx)}
</body>
</html>`;
}
