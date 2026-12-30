// Turns the posts in posts/*.md into the pages of the site.
// Used by the writing page (write/) in the browser, and by hand with: node build-local.mjs
export const LINKS = {
  Instagram: 'https://www.instagram.com/thomas.lrw/',
  YouTube: 'https://www.youtube.com/@thomaslrw',
  TikTok: 'https://www.tiktok.com/@thomaslrw',
  Substack: 'https://substack.com/@thomaslrw',
};
export const EMAIL = 'hello@thomaslrw.com';
// The password screen. '' opens the site to everyone. To change it, put in the SHA-256 of thomaslrw:PASSWORD.
// It keeps casual visitors out, nothing more: this repo and the page source can still be read.
const LOCK = 'a117ed31c15e24d2f60f36fea4c7e8792967355d83504b74bdc5c181529dd79b';
const V = '2026-12-30h';   // change this whenever style.css or main.js changes, so browsers fetch the new one
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const inline = s => esc(s)
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
  .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

export function readPost(slug, text) {
  text = text.replace(/\r/g, '');
  const cut = text.indexOf('\n---\n');
  const p = { slug, title: '', date: '', intro: '', seed: 7.4, body: text.slice(cut + 5).trim() };
  for (const line of text.slice(0, cut).split('\n')) {
    const i = line.indexOf(': ');
    if (i > 0) p[line.slice(0, i)] = line.slice(i + 2).trim();
  }
  p.seed = parseFloat(p.seed) || 7.4;
  return p;
}
export const writePost = p => `title: ${p.title}\ndate: ${p.date}\nseed: ${p.seed}\nintro: ${p.intro}\n---\n${p.body.trim()}\n`;

export function bodyHtml(body, up = '../', src = f => up + 'img/posts/' + f) {
  return body.trim().split(/\n\s*\n/).filter(Boolean).map(b => {
    const pic = b.match(/^!\[([^\]]*)\]\(([\w.-]+)\)$/);
    if (pic) return `<figure><img src="${esc(src(pic[2]))}" alt="${esc(pic[1])}" loading="lazy">${pic[1] ? `<figcaption>${esc(pic[1])}</figcaption>` : ''}</figure>`;
    if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
    if (b.startsWith('! ')) return `<p class="big">${inline(b.slice(2))}</p>`;
    return `<p>${inline(b).replace(/\n/g, '<br>')}</p>`;
  }).join('\n');
}
// About: every "## heading" starts a section, with its photo on one side and the words on the other.
export function aboutHtml(body, up, src) {
  return body.trim().split(/\n(?=## )/).map(part => {
    const pic = part.match(/^!\[[^\]]*\]\([\w.-]+\)$/m), words = pic ? part.replace(pic[0], '') : part;
    const img = pic ? bodyHtml(pic[0], up, src).replace(/<figcaption>.*?<\/figcaption>/, '') : '';
    return `<section class="part">${img}<div>${bodyHtml(words, up, src)}</div></section>`;
  }).join('\n');
}
const M = 'January February March April May June July August September October November December'.split(' ');
export const niceDate = d => { const [y, m, day] = d.split('-'); return `${+day} ${M[m - 1]} ${y}`; };
const mins = p => { const n = Math.max(1, Math.round(p.body.split(/\s+/).length / 220)); return `${n} minute read`; };

const gateHead = `<style>html:not(.open) body>:not(.gate),html.open .gate{display:none}</style><script>try{if(localStorage.getItem('art-open')==='${LOCK}')document.documentElement.classList.add('open')}catch(e){}</script>`;
const gate = `<section class="gate"><form><p class="mark">thomas lrw</p><label for="pass">Enter the password</label><div><input id="pass" type="password" inputmode="numeric" autocomplete="off" required><button>Enter</button></div><p class="no" role="status"></p></form></section>
<script>document.querySelector('.gate form').onsubmit=async e=>{e.preventDefault();const i=document.getElementById('pass'),b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('thomaslrw:'+i.value.trim())),h=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');if(h==='${LOCK}'){try{localStorage.setItem('art-open',h)}catch(e){}document.documentElement.classList.add('open');scrollTo(0,0)}else{i.value='';i.focus();document.querySelector('.gate .no').textContent='That’s not it. Try again.'}}</script>`;

// Returns { 'path/file.html': '<!DOCTYPE html>…' } for every page.
export function buildSite(all) {
  const about = all.find(p => p.slug === '_about');         // the About page is kept like a post
  let posts = all.filter(p => p !== about);
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  const out = {};
  const page = (path, title, desc, cur, body) => {
    const up = path ? '../' : './';
    const nav = [['posts', 'Posts'], ['about', 'About']]
      .map(([k, t]) => `<a href="${up}${k}/"${k === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('');
    const foot = `<div class="foot">${path ? `<a class="mark" href="${up}">thomas lrw</a>` : ''}${Object.entries(LINKS).map(([t, u]) => `<a href="${u}">${t}</a>`).join('')}<a href="mailto:${EMAIL}">${EMAIL}</a></div>`;
    out[(path ? path + '/' : '') + 'index.html'] = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>thomaslrw</title>
${LOCK ? '<meta name="robots" content="noindex">' : `<meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">`}
<link rel="icon" type="image/png" href="${up}img/icon.png"><link rel="apple-touch-icon" href="${up}img/icon-phone.png"><meta name="theme-color" content="${path ? '#d6d3cb' : '#10131a'}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300;400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;1,6..72,300;1,6..72,600&display=swap">
<link rel="stylesheet" href="${up}style.css?v=${V}">${LOCK ? gateHead : ''}</head><body${path ? ' class="page"' : ''}>${LOCK ? gate : ''}
<header><div class="w"><a class="mark" href="${up}">thomas lrw</a><nav aria-label="Main">${nav}</nav></div></header>
<main>${body(up, foot)}</main>
${path ? `<footer class="up"><canvas class="flow" data-s="12.7" data-m="hero"></canvas><div class="w"><p class="say">Come along from the start</p>
<a class="join" href="${LINKS.Substack}">Keep me posted</a><p class="msg">Now and then I’ll send you what I’m noticing, questioning and learning along the way.</p>
${foot}</div></footer>` : ''}
<script src="${up}main.js?v=${V}"></script></body></html>
`;
  };
  const L = posts[0];
  // Home is one screen: dark at the top, fading into stone, with the moving glow melting away at the line (see .one in style.css).
  page('', 'Thomas LRW', 'Life is far stranger and more wonderful than we give it credit for.', '', (up, foot) => `<section class="one"><canvas class="flow" data-s="7.4" data-m="one"></canvas><div class="w">
<figure class="quote"><blockquote>“Life is far stranger and more wonderful than I’ve given it credit for. It’s time I went and explored it.”</blockquote><figcaption>– You</figcaption></figure>
<div class="lead"><h1>Look a little closer</h1><p>I’m Thomas. I’m diving back into my curiosity and creativity, and learning to experience everything life has to offer again.</p>
<div class="sign"><a class="join" href="${LINKS.Substack}">Keep me posted</a><p>Now and then I’ll send you what I’m noticing and learning.</p></div></div>
<div class="me"><a class="pic" href="${up}about/" tabindex="-1" aria-hidden="true"><img src="${up}img/thomas-cafe.jpg" alt=""></a><div><p class="say">The best moments of my life have one thing in common. My mind was present, enjoying every detail to its full potential.</p>
<p class="go"><a href="${up}about/">A bit more about me</a>${L ? `<a href="${up}posts/${L.slug}/">Latest: ${esc(L.title)}</a>` : ''}</p></div></div>
${foot}</div></section>`);
  const photo = p => (p.body.match(/!\[[^\]]*\]\(([\w.-]+)\)/) || [])[1];      // a card shows the first photo in the post
  const card = (up, href, p, sub) => `<a class="card" href="${up}${href}/">${photo(p) ? `<img src="${up}img/posts/${photo(p)}" alt="" loading="lazy">` : `<canvas data-c="${p.seed + 5}"></canvas>`}<div><h2>${esc(p.title)}</h2><p>${esc(sub)}</p></div></a>`;
  const cards = up => [...posts.map(p => card(up, 'posts/' + p.slug, p, p.intro)), ...(about ? [card(up, 'about', about, about.intro || 'Getting caught up, losing presence, and finding my way back.')] : [])];
  page('posts', 'Posts', 'Thoughts, art and everything in between.', 'posts', up => `<section class="stack"><div class="w"><h1>Posts</h1><div class="cards">${cards('../').join('')}${cards('../').length < 4 ? '<p class="soon say">More coming soon</p>' : ''}</div></div></section>`);
  page('about', about ? about.title : 'About', 'Who Thomas is and how this started.', 'about', up => `<article class="about"><div class="w"><h1>${esc(about ? about.title : 'Hi, I’m Thomas')}</h1>${about && about.intro ? `<p class="say lead">${esc(about.intro)}</p>` : ''}${about ? aboutHtml(about.body, up) : ''}</div></article>`);
  for (const p of posts) {
    page('posts/' + p.slug, p.title, p.intro, 'posts', up => `<article class="post"><div class="top"><h1>${esc(p.title)}</h1><small>${niceDate(p.date)}, ${mins(p)}</small></div><div class="body">${bodyHtml(p.body, up)}</div></article>`);
    const k = `posts/${p.slug}/index.html`;             // one folder deeper than the rest
    out[k] = out[k].replaceAll('"../', '"../../');
  }
  return out;
}
