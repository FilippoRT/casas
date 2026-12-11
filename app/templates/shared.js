// Shared pieces for the house-site templates: data shaping, contact links,
// document head, gallery lightbox and the sticky contact bar.
import {
  esc,
  formatNumber,
  formatPrice,
  propertyTypeLabels,
  timeOnMarketLabels,
  displayHighlight,
} from "../views/shared.js";

export { esc };

const PUBLIC_ORIGIN = process.env.PUBLIC_ORIGIN || "https://casas.myownjarvis.uk";

// Accent colours, all with ≥ 4.5:1 contrast against white text.
export const ACCENTS = {
  mar: "#1f4e6b",
  oliva: "#4b5728",
  terracota: "#9a4529",
  salvia: "#3b5f50",
  areia: "#7a5c32",
  carvao: "#2b2a27",
};

// Lighter companions for text/links on dark backgrounds (moderno).
export const ACCENTS_ON_DARK = {
  mar: "#8fc1de",
  oliva: "#c4cf8f",
  terracota: "#eea98e",
  salvia: "#9fcbb6",
  areia: "#e2c48f",
  carvao: "#d9d6cf",
};

const TYPE_NOUN = {
  apartamento: { word: "apartamento", of: "do apartamento" },
  moradia: { word: "moradia", of: "da moradia" },
  outro: { word: "imóvel", of: "do imóvel" },
};

export function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "";
}

function plural(n, one, many) {
  return `${formatNumber(n)} ${Number(n) === 1 ? one : many}`;
}

function contactFor(a) {
  const first = firstName(a.sellerName);
  const noun = TYPE_NOUN[a.propertyType] || TYPE_NOUN.outro;
  const value = String(a.contactValue || "").trim();
  if (a.contactType === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    const msg = `Olá${first ? ` ${first}` : ""}, vi o site ${noun.of} em ${a.location} e gostava de saber mais.`;
    return {
      href: `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,
      label: first ? `Falar com ${first}` : "Falar pelo WhatsApp",
      channel: "WhatsApp",
      display: "",
      external: true,
    };
  }
  if (a.contactType === "email") {
    return {
      href: `mailto:${value}?subject=${encodeURIComponent(`Pedido de informação: ${noun.word} em ${a.location}`)}`,
      label: first ? `Escrever a ${first}` : "Enviar email",
      channel: "Email",
      display: value,
      external: false,
    };
  }
  return {
    href: `tel:${value.replace(/[^\d+]/g, "")}`,
    label: first ? `Ligar a ${first}` : "Ligar",
    channel: "Telemóvel",
    display: value,
    external: false,
  };
}

// Everything a template needs, already shaped and labelled. Templates only lay it out.
export function buildContext({ lead, content, baseUrl }) {
  const a = lead.answers;
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const photos = content.order.map((file, i) => ({
    file,
    index: i,
    src: `${base}photos/${file}`,
    caption: content.captions?.[file] || "",
    alt: content.captions?.[file] || `Fotografia ${i + 1} do imóvel`,
  }));
  const hero = photos.find((p) => p.file === content.hero) || photos[0];
  const typeLabel = propertyTypeLabels[a.propertyType] || "Imóvel";
  const facts = [
    { value: formatNumber(a.bedrooms), label: Number(a.bedrooms) === 1 ? "quarto" : "quartos", long: plural(a.bedrooms, "quarto", "quartos") },
    { value: formatNumber(a.bathrooms), label: Number(a.bathrooms) === 1 ? "casa de banho" : "casas de banho", long: plural(a.bathrooms, "casa de banho", "casas de banho") },
    { value: `${formatNumber(a.areaM2)} m²`, label: "área", long: `${formatNumber(a.areaM2)} m²` },
  ];
  const market = a.timeOnMarket && a.timeOnMarket !== "ainda-nao" ? timeOnMarketLabels[a.timeOnMarket] : "";
  return {
    lead,
    content,
    a,
    base,
    photos,
    hero,
    typeLabel,
    noun: (TYPE_NOUN[a.propertyType] || TYPE_NOUN.outro).word,
    price: formatPrice(a.price),
    location: a.location,
    facts,
    market,
    highlights: (a.highlights || []).map(displayHighlight).filter(Boolean),
    sellerFirst: firstName(a.sellerName),
    sellerName: String(a.sellerName || "").trim(),
    contact: contactFor(a),
    mapSrc: `https://maps.google.com/maps?q=${encodeURIComponent(a.location)}&output=embed`,
    headline: content.headline || `${typeLabel} em ${a.location}`,
    intro: content.intro || "",
    description: Array.isArray(content.description) ? content.description : [],
    accent: ACCENTS[content.accent] || ACCENTS.mar,
    accentOnDark: ACCENTS_ON_DARK[content.accent] || ACCENTS_ON_DARK.mar,
    ogImage: `${PUBLIC_ORIGIN}${base}photos/${hero.file}`,
  };
}

export function head(ctx, { fonts, css, themeColor }) {
  const title = `${ctx.headline} · ${ctx.price}`;
  const desc = ctx.intro || `${ctx.typeLabel} em ${ctx.location}, ${ctx.price}.`;
  return `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="${esc(themeColor)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(ctx.ogImage)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">
<link rel="preload" as="image" href="${esc(ctx.hero.src)}" fetchpriority="high">
<style>
${BASE_CSS}
${css}
</style>
</head>`;
}

const BASE_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit}
button{font:inherit;color:inherit}
h1,h2,h3{text-wrap:balance;margin:0}
p{text-wrap:pretty}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.num{font-variant-numeric:tabular-nums lining-nums}
.photo-btn{all:unset;display:block;cursor:zoom-in;position:relative;width:100%}
.photo-btn img{width:100%;height:100%;object-fit:cover}
.photo-btn:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.map-frame{position:relative;width:100%;aspect-ratio:4/3;overflow:hidden}
.map-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
@media (min-width:900px){.map-frame{aspect-ratio:21/9}}
.hero-img{animation:hero-settle 1.6s cubic-bezier(.16,1,.3,1) both}
@keyframes hero-settle{from{transform:scale(1.045)}to{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.hero-img{animation:none}html{scroll-behavior:auto}}

/* sticky contact bar */
.sticky{position:fixed;left:0;right:0;bottom:0;z-index:40;padding:10px 14px calc(10px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:12px;justify-content:space-between;transition:transform .45s cubic-bezier(.16,1,.3,1)}
.js .sticky{transform:translateY(130%)}
.js .sticky.on{transform:none}
.sticky .sticky-price{font-weight:600;white-space:nowrap}
.sticky .sticky-price small{display:block;font-weight:400;font-size:.75rem;opacity:.75;max-width:42vw;overflow:hidden;text-overflow:ellipsis}
.cta{display:inline-flex;align-items:center;justify-content:center;gap:.6em;min-height:52px;padding:0 1.5em;border-radius:999px;background:var(--accent);color:#fff;text-decoration:none;font-weight:600;letter-spacing:.005em;transition:transform .2s ease,filter .2s ease}
.cta:hover{filter:brightness(1.12)}
.cta:active{transform:scale(.98)}
.cta:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.cta svg{width:1.15em;height:1.15em;flex:none}
@media (min-width:900px){
  .sticky{left:auto;right:24px;bottom:24px;padding:8px 8px 8px 20px;border-radius:999px}
}
body{padding-bottom:84px}

/* lightbox */
.lb{position:fixed;inset:0;z-index:60;display:none;background:rgba(12,12,11,.96);color:#f4f2ee}
.lb.open{display:grid;grid-template-rows:auto 1fr auto}
.lb-top{display:flex;justify-content:space-between;align-items:center;padding:12px 14px}
.lb-count{font-size:.9rem;opacity:.8}
.lb-stage{position:relative;display:flex;align-items:center;justify-content:center;min-height:0;padding:0 8px;touch-action:pan-y}
.lb-stage img{max-width:100%;max-height:100%;object-fit:contain;border-radius:4px}
.lb-cap{padding:12px 16px calc(16px + env(safe-area-inset-bottom));text-align:center;font-size:.95rem;opacity:.85;min-height:1.5em}
.lb button{background:rgba(255,255,255,.1);border:0;border-radius:999px;width:48px;height:48px;display:grid;place-items:center;cursor:pointer;color:#fff}
.lb button:hover{background:rgba(255,255,255,.2)}
.lb button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.lb-prev,.lb-next{position:absolute;top:50%;transform:translateY(-50%)}
.lb-prev{left:10px}.lb-next{right:10px}
@media (max-width:600px){.lb-prev,.lb-next{top:auto;bottom:-56px;transform:none}.lb-prev{left:16px}.lb-next{right:16px}}
`;

const ICON = {
  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4Z"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>`,
  next: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>`,
};

export function contactIcon(ctx) {
  const t = ctx.a.contactType;
  return t === "whatsapp" ? ICON.whatsapp : t === "email" ? ICON.mail : ICON.phone;
}

export function ctaLink(ctx, extraClass = "") {
  const c = ctx.contact;
  const ext = c.external ? ' target="_blank" rel="noopener"' : "";
  return `<a class="cta ${extraClass}" href="${esc(c.href)}"${ext}>${contactIcon(ctx)}<span>${esc(c.label)}</span></a>`;
}

// One photo tile that opens the lightbox.
export function photoButton(p, { sizes = "100vw", eager = false } = {}) {
  return `<button class="photo-btn" type="button" data-lb="${p.index}" aria-label="Ampliar: ${esc(p.alt)}"><img src="${esc(p.src)}" alt="${esc(p.alt)}" sizes="${sizes}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></button>`;
}

export function stickyBar(ctx) {
  return `<div class="sticky" id="sticky" role="region" aria-label="Contacto rápido">
  <p class="sticky-price num" style="margin:0">${esc(ctx.price)}<small>${esc(ctx.typeLabel)} · ${esc(ctx.location)}</small></p>
  ${ctaLink(ctx)}
</div>`;
}

export function footerLine(ctx) {
  return `Contacto direto com ${ctx.sellerName ? esc(ctx.sellerName) : "o vendedor"}, sem intermediários.`;
}

// Lightbox markup + the page script (sticky bar reveal and gallery viewer).
export function scripts(ctx) {
  const data = ctx.photos.map((p) => ({ src: p.src, cap: p.caption, alt: p.alt }));
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Fotografias">
  <div class="lb-top"><span class="lb-count num" id="lb-count"></span><button type="button" id="lb-close" aria-label="Fechar">${ICON.close}</button></div>
  <div class="lb-stage" id="lb-stage">
    <button type="button" class="lb-prev" id="lb-prev" aria-label="Fotografia anterior">${ICON.prev}</button>
    <img id="lb-img" alt="">
    <button type="button" class="lb-next" id="lb-next" aria-label="Fotografia seguinte">${ICON.next}</button>
  </div>
  <p class="lb-cap" id="lb-cap"></p>
</div>
<script>
(function(){
  var d=document.documentElement;d.classList.add('js');
  var photos=${json};
  var sticky=document.getElementById('sticky'),hero=document.querySelector('[data-hero]');
  if(sticky&&hero&&'IntersectionObserver' in window){
    new IntersectionObserver(function(e){sticky.classList.toggle('on',!e[0].isIntersecting)},{rootMargin:'0px 0px -35% 0px'}).observe(hero);
  }else if(sticky){sticky.classList.add('on')}
  var lb=document.getElementById('lb'),img=document.getElementById('lb-img'),cap=document.getElementById('lb-cap'),count=document.getElementById('lb-count');
  var i=0,last=null,x0=null;
  function show(n){i=(n+photos.length)%photos.length;var p=photos[i];img.src=p.src;img.alt=p.alt;cap.textContent=p.cap||'';count.textContent=(i+1)+' / '+photos.length}
  function open(n){last=document.activeElement;show(n);lb.classList.add('open');document.body.style.overflow='hidden';document.getElementById('lb-close').focus()}
  function close(){lb.classList.remove('open');document.body.style.overflow='';if(last)last.focus()}
  document.addEventListener('click',function(e){var b=e.target.closest('[data-lb]');if(b){open(+b.getAttribute('data-lb'))}});
  document.getElementById('lb-close').onclick=close;
  document.getElementById('lb-prev').onclick=function(){show(i-1)};
  document.getElementById('lb-next').onclick=function(){show(i+1)};
  document.addEventListener('keydown',function(e){if(!lb.classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)});
  var st=document.getElementById('lb-stage');
  st.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
  st.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>45)show(dx<0?i+1:i-1);x0=null},{passive:true});
  if(photos.length<2){document.getElementById('lb-prev').hidden=true;document.getElementById('lb-next').hidden=true}
})();
</script>`;
}
