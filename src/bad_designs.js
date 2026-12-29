// Made Bad Designs (30-Dec-2026): /bad-designs gallery, one page per example with its own share picture, and a sitemap.
// Data and pictures live in R2 under bad/ (built and uploaded by scripts/build_bad_designs.py); no D1.
//   bad/data.json      [{s,t,w,k,by,lic,lu,src,lib,iw,ih}]  s = slug, k = kind, by = photographer, lu = licence link
//   bad/p/<s>.webp     the picture          bad/c/<s>.jpg   1080 x 1350 post card        bad/o/<s>.jpg   1200 x 630 link preview
const PATH = "/bad-designs", NAME = "Made Bad Designs";
const H1 = { "": "Funny signs, screens, charts and products that went wrong, and what went wrong with them." };
const KINDS = { "confusing-signs": "Confusing signs", "typos": "Typos", "type-and-kerning": "Type and kerning", "products-and-places": "Products and places", "screens": "Screens", "charts": "Charts" };
// Search phrases for titles and descriptions (US searches a month, Dec 2026: funny signs 9,900; design fails 4,400; misleading graphs 4,400; bad designs 1,600; bad charts 1,300; bad signs 1,000)
const SEO = {
  "confusing-signs": ["Funny Signs", (n) => `Funny Signs: ${n} Bad Signs and Design Fails`, (n) => `${n} funny signs from real life that make no sense. See what went wrong with each bad sign and share your favorite.`],
  "typos": ["Funny Typo", (n) => `Funny Typos on Signs: ${n} Design Fails`, (n) => `${n} funny typos and translation fails on real signs, menus and packaging. See what each one meant to say and share your favorite.`],
  "type-and-kerning": ["Bad Typography", (n) => `Bad Kerning and Bad Typography: ${n} Examples`, (n) => `${n} real examples of bad kerning, bad typography and odd font choices. See what went wrong with each design fail and share your favorite.`],
  "products-and-places": ["Design Fail", (n) => `Poorly Designed Products and Places: ${n} Design Fails`, (n) => `${n} poorly designed products, paths, doors and stairs from real life. See what went wrong with each design fail and share your favorite.`],
  "screens": ["Bad UI", (n) => `Bad UI Examples: ${n} Funny Error Screens`, (n) => `${n} bad UI examples from real life: funny error messages and broken screens. See what went wrong and share your favorite.`],
  "charts": ["Misleading Graph", (n) => `Misleading Graphs: ${n} Bad Charts Explained`, (n) => `${n} misleading graphs and bad charts, with a plain explanation of what is wrong in each one.`],
};
let MEM = null, MEM_AT = 0;

async function load(env) {
  if (MEM && Date.now() - MEM_AT < 300000) return MEM;
  const obj = await env.BUCKET.get("bad/data.json");
  if (!obj) return MEM || [];
  MEM = JSON.parse(await obj.text()); MEM_AT = Date.now();
  return MEM;
}
const page = (body, status) => new Response(body, { status: status || 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" } });
const miss = () => new Response("not found", { status: 404, headers: { "Content-Type": "text/plain" } });

const CSS = `:root{--bg:#fafafa;--surface:#fff;--border:#e5e5e5;--text:#171717;--muted:#666}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}a{color:inherit}
.wrap{max-width:1240px;margin:0 auto;padding:1.25rem 1.25rem 5rem}.top{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;font-size:.85rem;color:var(--muted);margin:0 0 1.6rem}.top a,.crumb a{text-decoration:none}.top a:hover,.crumb a:hover{text-decoration:underline}
h1{font-size:clamp(2rem,5vw,3.1rem);line-height:1.08;letter-spacing:-.02em;margin:0 0 .6rem}.lead{font-size:1.1rem;color:var(--muted);max-width:640px;margin:0 0 1.6rem}
.f{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1.6rem}.f a{display:inline-flex;align-items:center;min-height:42px;padding:0 .95rem;border:1px solid var(--border);border-radius:21px;background:var(--surface);text-decoration:none;font-size:.92rem}.f a span{color:var(--muted);margin-left:.4rem}.f .on{background:var(--text);color:var(--bg);border-color:var(--text)}.f .on span{color:inherit;opacity:.7}
.g{columns:3;column-gap:20px}@media(max-width:980px){.g{columns:2}}@media(max-width:620px){.g{columns:1}}
.c{break-inside:avoid;display:block;margin:0 0 20px;border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--surface)}.c img{display:block;width:100%;height:auto}.c .tx{padding:.9rem 1rem 1rem}.c h2,.c h3{font-size:1.14rem;line-height:1.25;margin:0 0 .35rem}.c h2 a,.c h3 a{text-decoration:none}.c h2 a:hover,.c h3 a:hover{text-decoration:underline}.c p{margin:0 0 .6rem;font-size:.96rem}.cr{font-size:.78rem!important;line-height:1.45;color:var(--muted);margin:0!important;overflow-wrap:anywhere}
.crumb{font-size:.85rem;color:var(--muted);margin:0 0 1rem}.d{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(280px,1fr);gap:2rem;align-items:start}@media(max-width:820px){.d{grid-template-columns:1fr;gap:1.2rem}}.d>div>img{display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--border);background:var(--surface)}.d h1{font-size:clamp(1.7rem,4vw,2.4rem)}.why{font-size:1.12rem;margin:0 0 1.2rem}
.bt{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin:0 0 1rem}.b{font:inherit;font-weight:600;font-size:.94rem;min-height:46px;padding:0 .9rem;border-radius:8px;border:1px solid var(--text);background:var(--text);color:var(--bg);cursor:pointer;text-decoration:none;display:flex;align-items:center;justify-content:center;text-align:center}.b.o{background:var(--surface);color:var(--text);border-color:var(--border)}a:focus-visible,button:focus-visible{outline:3px solid #2f6fed;outline-offset:2px}
.nx{display:flex;justify-content:space-between;gap:1rem;margin:2rem 0;font-weight:600}.nx a{text-decoration:none;padding:.6rem 0}.more{font-size:1.3rem;margin:2.2rem 0 1rem}.note{margin-top:2.5rem;padding-top:1.1rem;border-top:1px solid var(--border);color:var(--muted);font-size:.82rem;max-width:70ch}`;

export async function badDesignsRoute(path, request, env, ctx, base, H) {
  if (path !== PATH && !path.startsWith(PATH + "/")) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const e = H.escHtml, site = (env.ALLOWED_ORIGIN || "https://madegooddesigns.com").replace(/\/$/, ""), root = base + PATH, rest = path.slice(PATH.length + 1);
  // pictures
  const im = rest.match(/^(p|c|o)\/([a-z0-9-]+)\.(webp|jpg)$/);
  if (im) return H.edgeCache(request, ctx, 2592000, async () => {
    const o = await env.BUCKET.get(`bad/${rest}`);
    return o ? new Response(o.body, { headers: { "Content-Type": im[3] === "webp" ? "image/webp" : "image/jpeg", "Cache-Control": "public, max-age=2592000", "ETag": o.httpEtag } }) : miss();
  });
  const A = await load(env);
  if (!A.length) return new Response("Please try again in a moment.", { status: 503, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  if (rest === "sitemap.xml") {
    const urls = [root, ...Object.keys(KINDS).filter((k) => A.some((d) => d.k === k)).map((k) => `${root}/type/${k}`), ...A.map((d) => `${root}/${d.s}`)];
    const img = Object.fromEntries(A.map((d) => [`${root}/${d.s}`, `${site}${root}/p/${d.s}.webp`]));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` + urls.map((u) => `<url><loc>${site}${u}</loc>${img[u] ? `<image:image><image:loc>${img[u]}</image:loc></image:image>` : ""}</url>`).join("\n") + `\n</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  }
  const credit = (d, links) => d.art ? e(d.by) : `Source: ${e(d.by)} on ${links ? `<a href="${e(d.src)}" rel="nofollow noopener" target="_blank">${e(d.lib)}</a>` : e(d.lib)} · ${d.lu && links ? `<a href="${e(d.lu)}" rel="license nofollow noopener" target="_blank">${e(d.lic)}</a>` : e(d.lic)}`;
  const card = (d, i, h) => `<article class="c"><a href="${root}/${d.s}" tabindex="-1" aria-hidden="true"><img src="${root}/p/${d.s}.webp" width="${d.iw}" height="${d.ih}" alt=""${i < 6 ? "" : ' loading="lazy"'}></a><div class="tx"><${h}><a href="${root}/${d.s}">${e(d.t)}</a></${h}><p>${e(d.w)}</p>${d.art ? `<p><a href="${site}${e(d.art)}">Read the full story</a></p>` : ""}<p class="cr">${credit(d, true)}</p></div></article>`;
  const head = (t, m, can, img, iw, ih, ld) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${H.GTAG}<title>${e(t)}</title><meta name="description" content="${e(m)}"><link rel="canonical" href="${e(can)}"><meta name="robots" content="max-image-preview:large"><meta property="og:type" content="website"><meta property="og:site_name" content="Made Good Designs"><meta property="og:title" content="${e(t)}"><meta property="og:description" content="${e(m)}"><meta property="og:url" content="${e(can)}"><meta property="og:image" content="${e(img)}"><meta property="og:image:width" content="${iw}"><meta property="og:image:height" content="${ih}"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script><style>${CSS}</style></head><body><div class="wrap"><div class="top"><a href="${site}/">← madegooddesigns.com</a><a href="${base || "/"}">Design inspiration</a></div>`;
  const foot = `<p class="note">Photos are used under the license shown next to each one, resized by Made Good Designs. The captions are ours. If a photo is yours and you want it changed or removed, write to <a href="mailto:hello@madegooddesigns.com">hello@madegooddesigns.com</a>.</p></div></body></html>`;
  const list = (k) => {
    const L = k ? A.filter((d) => d.k === k) : A, can = site + root + (k ? "/type/" + k : ""), n = {};
    A.forEach((d) => { n[d.k] = (n[d.k] || 0) + 1; });
    const T = k ? SEO[k][1](L.length) : `Bad Design Examples: ${A.length} Funny Design Fails | ${NAME}`;
    const M = k ? SEO[k][2](L.length) : `${A.length} funny bad design examples from real life: design fails, funny signs, typos and bad kerning. See what went wrong with each one and share your favorite.`;
    const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: k ? KINDS[k] : NAME, url: can, description: M, publisher: { "@type": "Organization", name: "Made Good Designs", url: site }, mainEntity: { "@type": "ItemList", numberOfItems: L.length, itemListElement: L.slice(0, 50).map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.t, url: `${site}${root}/${d.s}` })) } };
    const chip = (href, t, c, on) => `<a href="${href}"${on ? ' class="on" aria-current="page"' : ""}>${t}<span>${c}</span></a>`;
    return head(T, M, can, `${site}${root}/o/${L[0].s}.jpg`, 1200, 630, ld) + (k ? `<nav class="crumb"><a href="${root}">${NAME}</a> › ${KINDS[k]}</nav>` : "") + `<h1>${k ? KINDS[k] : NAME}</h1><p class="lead">${k ? `${L.length} examples, and what went wrong with each one.` : H1[""]}</p><nav class="f" aria-label="Type of mistake">${chip(root, "All", A.length, !k)}${Object.keys(KINDS).filter((x) => n[x]).map((x) => chip(`${root}/type/${x}`, KINDS[x], n[x], x === k)).join("")}</nav><main class="g">${L.map((d, i) => card(d, i, "h2")).join("")}</main>` + foot;
  };
  if (!rest) return page(H.themeify(list("")));
  const km = rest.match(/^type\/([a-z-]+)$/);
  if (km) return KINDS[km[1]] && A.some((d) => d.k === km[1]) ? page(H.themeify(list(km[1]))) : miss();
  const i = A.findIndex((d) => d.s === rest);
  if (i < 0) return miss();
  const d = A[i], u = `${site}${root}/${d.s}`, q = encodeURIComponent, cardImg = `${root}/c/${d.s}.jpg`, nx = A[(i + 1) % A.length], pv = A[(i + A.length - 1) % A.length];
  const same = A.filter((x) => x.k === d.k && x.s !== d.s), at = same.length ? i % same.length : 0, more = same.slice(at).concat(same.slice(0, at)).slice(0, 6);
  const sf = SEO[d.k][0].replace(/s$/, ""), T = `${d.t}: ${sf} | ${NAME}`.length > 65 ? `${d.t}: ${sf}` : `${d.t}: ${sf} | ${NAME}`;
  const M0 = `${sf === "Bad UI" || sf === "Bad Typography" ? sf + " example" : sf}: ${d.w}`, M = M0.length > 158 ? M0.slice(0, 155).replace(/\s+\S*$/, "") + "…" : M0;
  const ld = { "@context": "https://schema.org", "@type": "ImageObject", name: d.t, caption: d.w, contentUrl: `${site}${root}/p/${d.s}.webp`, url: u, width: d.iw, height: d.ih, ...(d.art ? { creditText: "Made Good Designs", creator: { "@type": "Organization", name: "Made Good Designs" }, mainEntityOfPage: site + d.art } : { creditText: `${d.by} on ${d.lib}`, creator: { "@type": "Person", name: d.by }, acquireLicensePage: d.src }), ...(d.lu ? { license: d.lu } : {}), isPartOf: { "@type": "CollectionPage", name: NAME, url: site + root } };
  return page(H.themeify(head(T, M, u, `${site}${root}/o/${d.s}.jpg`, 1200, 630, ld)
    + `<nav class="crumb"><a href="${root}">${NAME}</a> › <a href="${root}/type/${d.k}">${KINDS[d.k]}</a></nav><main class="d"><div><img src="${root}/p/${d.s}.webp" width="${d.iw}" height="${d.ih}" alt="${e(d.t)}"></div><div><h1>${e(d.t)}</h1><p class="why">${e(d.w)}</p>${d.art ? `<a class="b" style="margin:0 0 .5rem" href="${site}${e(d.art)}">Read the full story</a>` : ""}<div class="bt"><button class="b" id="go" type="button" hidden>Share picture</button><a class="b" id="dl" href="${cardImg}" download="made-bad-designs-${d.s}.jpg">Download to post</a><button class="b o" id="cp" type="button">Copy link</button><a class="b o" href="https://www.pinterest.com/pin/create/button/?url=${q(u)}&amp;media=${q(site + cardImg)}&amp;description=${q(d.t + ". " + d.w)}" target="_blank" rel="noopener nofollow">Pinterest</a><a class="b o" href="https://twitter.com/intent/tweet?url=${q(u)}&amp;text=${q(d.t)}" target="_blank" rel="noopener nofollow">X</a><a class="b o" href="https://www.facebook.com/sharer/sharer.php?u=${q(u)}" target="_blank" rel="noopener nofollow">Facebook</a><a class="b o" href="https://www.reddit.com/submit?url=${q(u)}&amp;title=${q(d.t)}" target="_blank" rel="noopener nofollow">Reddit</a></div><p class="cr">${credit(d, true)}</p></div></main><nav class="nx"><a href="${root}/${pv.s}">← ${e(pv.t)}</a><a href="${root}/${nx.s}">${e(nx.t)} →</a></nav>${more.length ? `<h2 class="more">More ${KINDS[d.k].toLowerCase()}</h2><div class="g">${more.map((x, j) => card(x, j + 6, "h3")).join("")}</div>` : ""}`
    + `<script>(function(){var g=document.getElementById("go"),c=document.getElementById("cp"),u=${JSON.stringify(u)},m=${JSON.stringify(cardImg)},f=null;c.onclick=function(){navigator.clipboard.writeText(u).then(function(){c.textContent="Copied";setTimeout(function(){c.textContent="Copy link"},1600)})};try{if(navigator.canShare&&navigator.canShare({files:[new File([""],"a.jpg",{type:"image/jpeg"})]})){g.hidden=false;fetch(m).then(function(r){return r.blob()}).then(function(b){f=new File([b],"made-bad-designs-${d.s}.jpg",{type:"image/jpeg"})});g.onclick=function(){if(f)navigator.share({files:[f],title:document.title}).catch(function(){});else location.href=m}}}catch(x){}})()</script>` + foot));
}
