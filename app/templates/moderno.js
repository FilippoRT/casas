// Moderno: dark gallery, sharp grotesk, photographs edge to edge like a lit showroom.
import { esc, head, ctaLink, photoButton, stickyBar, footerLine, scripts } from "./shared.js";

const FONTS = "family=Schibsted+Grotesk:wght@400;500;600;700";

const css = (ctx) => `
:root{--bg:#121211;--bg-2:#1c1c1a;--ink:#f2f0eb;--muted:#a9a59c;--rule:rgba(242,240,235,.14);--accent:${ctx.accent};--hi:${ctx.accentOnDark};
--sans:"Schibsted Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif}
html{color-scheme:dark}
body{background:var(--bg);color:var(--ink);font:400 1rem/1.6 var(--sans)}
::selection{background:var(--hi);color:#121211}
.wrap{width:min(1200px,100% - 36px);margin-inline:auto}

.hero{position:relative;height:100svh;min-height:520px;max-height:980px;overflow:hidden;display:flex;align-items:flex-end}
.hero>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,18,17,.35) 0%,rgba(18,18,17,0) 26%,rgba(18,18,17,0) 46%,rgba(18,18,17,.9) 88%,#121211 100%)}
.hero-text{position:relative;z-index:2;padding-bottom:36px}
.top{position:absolute;z-index:3;inset:0 0 auto;display:flex;justify-content:space-between;padding:18px;font-size:.85rem;font-weight:500;letter-spacing:.02em}
.top a{text-decoration:none;color:var(--ink)}
h1{font:700 clamp(2.6rem,11vw,6rem)/.95 var(--sans);letter-spacing:-.035em;max-width:14ch}
.line{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 20px;margin-top:20px}
.price{font:600 clamp(1.6rem,6vw,2.4rem)/1 var(--sans);letter-spacing:-.02em}
.where{color:var(--muted)}

.spec{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--rule);margin-top:8px}
.spec div{display:flex;justify-content:space-between;gap:12px;padding:14px 0;border-bottom:1px solid var(--rule)}
.spec div:nth-child(odd){padding-right:16px}
.spec div:nth-child(even){padding-left:16px;border-left:1px solid var(--rule)}
.spec dt{color:var(--muted);font-size:.9rem}
.spec dd{margin:0;font-weight:600}
@media (min-width:900px){.spec{grid-template-columns:repeat(3,1fr)}.spec div{padding:18px 16px!important;border-left:1px solid var(--rule)}.spec div:first-child{border-left:0}}

section{padding-top:clamp(72px,11vw,140px)}
h2{font:600 .85rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--hi);margin-bottom:28px}
.lead{font:500 clamp(1.45rem,4.6vw,2.3rem)/1.25 var(--sans);letter-spacing:-.015em;max-width:30ch;margin:0 0 32px}
.body{columns:1;max-width:68ch;color:#d6d3cc}
.body p{margin:0 0 1.1em}
@media (min-width:1000px){.about{display:grid;grid-template-columns:5fr 7fr;gap:64px;align-items:start}.lead{margin:0}}

.rows{list-style:none;margin:0;padding:0;border-top:1px solid var(--rule)}
.rows li{font:500 clamp(1.4rem,4.5vw,2rem)/1.2 var(--sans);letter-spacing:-.015em;padding:16px 0;border-bottom:1px solid var(--rule);display:flex;align-items:center;gap:14px}
.rows li::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--hi);flex:none}

.gallery{display:grid;gap:6px;margin-inline:calc(50% - 50vw);grid-template-columns:1fr}
.gallery figure{margin:0;position:relative}
.gallery .photo-btn{aspect-ratio:4/3;overflow:hidden;background:var(--bg-2)}
.gallery .photo-btn img{transition:transform .9s cubic-bezier(.16,1,.3,1)}
.gallery .photo-btn:hover img{transform:scale(1.025)}
.gallery figcaption{position:absolute;left:14px;bottom:12px;font-size:.78rem;font-weight:500;letter-spacing:.06em;text-transform:uppercase;background:rgba(18,18,17,.72);padding:6px 10px;border-radius:4px;pointer-events:none}
@media (min-width:800px){
  .gallery{grid-template-columns:repeat(12,1fr);gap:8px;margin-inline:0}
  .gallery figure{grid-column:span 6}
  .gallery figure:nth-child(4n+1){grid-column:span 7}
  .gallery figure:nth-child(4n+2){grid-column:span 5}
  .gallery figure:nth-child(4n+3){grid-column:span 5}
  .gallery figure:nth-child(4n+4){grid-column:span 7}
  .gallery figure:last-child:nth-child(odd){grid-column:1/-1}
  .gallery figure:last-child:nth-child(odd) .photo-btn{aspect-ratio:21/9}
}

.place .where-big{font:500 clamp(1.4rem,4.5vw,2rem)/1.2 var(--sans);margin:0 0 22px}
.map-frame{border-radius:6px;background:var(--bg-2)}
.map-frame iframe{filter:invert(.9) hue-rotate(180deg) saturate(.6) contrast(.9)}

.contact{padding-bottom:clamp(72px,11vw,140px)}
.contact-box{background:var(--bg-2);border-radius:14px;padding:clamp(28px,6vw,64px)}
.contact-box .big{font:700 clamp(2.2rem,8vw,4.4rem)/.98 var(--sans);letter-spacing:-.035em;margin:0 0 16px;max-width:14ch;color:var(--ink);text-transform:none}
.contact-box p{color:var(--muted);max-width:46ch;margin:0 0 28px}
.contact-box .direct{margin:18px 0 0;color:var(--ink)}
footer{padding:24px 0 30px;color:var(--muted);font-size:.85rem;border-top:1px solid var(--rule)}
footer .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between}
.sticky{background:rgba(28,28,26,.92);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-top:1px solid var(--rule)}
@media (min-width:900px){.sticky{border:1px solid var(--rule);box-shadow:0 16px 40px rgba(0,0,0,.45)}}
`;

export function render(ctx) {
  const gallery = ctx.photos
    .map(
      (p) => `<figure>${photoButton(p, { sizes: "(min-width:800px) 60vw, 100vw" })}${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}</figure>`
    )
    .join("\n");
  const spec = [
    { label: "Preço", value: ctx.price },
    { label: "Tipo", value: ctx.typeLabel },
    ...ctx.facts.map((f) => ({ label: f.label.charAt(0).toUpperCase() + f.label.slice(1), value: f.value })),
  ];
  if (ctx.market) spec.push({ label: "No mercado", value: ctx.market.replace(/^Há /, "") });
  if (spec.length % 2) spec.push({ label: "Localização", value: ctx.location.split(",")[0] });
  return `${head(ctx, { fonts: FONTS, css: css(ctx), themeColor: "#121211" })}
<body>
<header class="top"><span>${esc(ctx.location)}</span><a href="#contacto">Contacto</a></header>
<div class="hero" data-hero>
  <img class="hero-img" src="${esc(ctx.hero.src)}" alt="${esc(ctx.hero.alt)}" fetchpriority="high">
  <div class="wrap hero-text">
    <h1>${esc(ctx.headline)}</h1>
    <div class="line"><span class="price num">${esc(ctx.price)}</span><span class="where">${esc(ctx.typeLabel)} · ${esc(ctx.location)}</span></div>
  </div>
</div>
<main>
  <div class="wrap"><dl class="spec num">${spec.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join("")}</dl></div>

  <section class="wrap about" aria-labelledby="sobre">
    <div><h2 id="sobre">Sobre ${ctx.noun === "moradia" ? "a moradia" : ctx.noun === "apartamento" ? "o apartamento" : "o imóvel"}</h2>${ctx.intro ? `<p class="lead">${esc(ctx.intro)}</p>` : ""}</div>
    <div class="body">${ctx.description.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
  </section>

  ${ctx.highlights.length ? `<section class="wrap" aria-labelledby="destaques"><h2 id="destaques">Destaques</h2><ul class="rows">${ctx.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>` : ""}

  <section class="wrap" id="fotografias" aria-labelledby="fotos"><h2 id="fotos">Fotografias · ${ctx.photos.length}</h2><div class="gallery">${gallery}</div></section>

  <section class="wrap place" aria-labelledby="local"><h2 id="local">Localização</h2><p class="where-big">${esc(ctx.location)}</p>
    <div class="map-frame"><iframe src="${esc(ctx.mapSrc)}" title="Mapa: ${esc(ctx.location)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>

  <section class="wrap contact" id="contacto" aria-labelledby="visita">
    <div class="contact-box">
      <h2 id="visita" class="big">Venha ver ao vivo.</h2>
      <p>Fale diretamente com ${ctx.sellerFirst ? esc(ctx.sellerFirst) : "o vendedor"}: tire dúvidas ou combine um dia para a visita.</p>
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
