// Turns the posts in posts/*.md into the pages of the site.
// Used by the writing page (write/) in the browser, and by hand with: node build-local.mjs
export const LINKS = {
  Instagram: 'https://www.instagram.com/thomas.lrw/',
  YouTube: 'https://www.youtube.com/@thomaslrw',
  TikTok: 'https://www.tiktok.com/@thomaslrw',
  Substack: 'https://substack.com/@thomaslrw',
};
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
    if (b.startsWith('! ')) return `<p class="big">${inline(b.slice(2))}</p>`;
    return `<p>${inline(b).replace(/\n/g, '<br>')}</p>`;
  }).join('\n');
}
const M = 'January February March April May June July August September October November December'.split(' ');
export const niceDate = d => { const [y, m, day] = d.split('-'); return `${+day} ${M[m - 1]} ${y}`; };
const mins = p => { const n = Math.max(1, Math.round(p.body.split(/\s+/).length / 220)); return `${n} minute read`; };

const COVERED = [
  [33.2, 'What would you notice if you weren’t in a hurry?'],
  [5.6, 'When did you last have a properly slow day?'],
  [16.9, 'What did you love before anyone was watching?'],
  [44.1, 'What are you still learning?'],
  [27.5, 'Who would you be if you started today?'],
  [61.8, 'What would make today feel long, in a good way?'],
];

// Returns { 'path/file.html': '<!DOCTYPE html>…' } for every page.
export function buildSite(posts) {
  posts = [...posts].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
  const out = {};
  const page = (path, title, desc, cur, body, line) => {
    const up = path ? '../' : './';
    const nav = [['thoughts', 'Thoughts'], ['work', 'Work'], ['about', 'About']]
      .map(([k, t]) => `<a href="${up}${k}/"${k === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('');
    out[(path ? path + '/' : '') + 'index.html'] = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}${path ? ' | Thomas LRW' : ''}</title>
<meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<link rel="icon" href="${up}img/thomas-small.jpg">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@300;400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;1,6..72,300&display=swap">
<link rel="stylesheet" href="${up}style.css"></head><body>
<header${cur === 'about' ? ' class="dark"' : ''}><div class="w"><a class="mark" href="${up}">thomas lrw</a><nav aria-label="Main">${nav}</nav></div></header>
<main>${body(up)}</main>
<footer class="up"><canvas class="flow" data-s="12.7" data-m="hero"></canvas><div class="w"><p class="say">${line}</p>
<a class="join" href="${LINKS.Substack}">Get them by email</a><p class="msg">It’s free, on Substack. I’ll tell you when a painting’s ready, too.</p>
<div class="foot"><a class="mark" href="${up}">thomas lrw</a>${Object.entries(LINKS).map(([t, u]) => `<a href="${u}">${t}</a>`).join('')}</div></div></footer>
<script src="${up}main.js"></script></body></html>
`;
  };
  const each = 'I write one of these for every painting. Want the next one?';
  const L = posts[0];
  page('', 'Thomas LRW', 'Thirty paintings, and the thoughts behind them.', '', up => `<section class="hero"><canvas class="flow" data-s="7.4" data-m="hero"></canvas><div class="w"><h1>Learning to notice things again</h1><p>I’m Thomas. I’m making thirty paintings, and writing down the thought behind each one.</p></div></section>
${L ? `<section class="latest"><div class="w"><a href="${up}thoughts/${L.slug}/"><canvas data-c="${L.seed + 5}" data-r="1.25"></canvas><div><small>Latest thought</small><h2>${esc(L.title)}</h2><p class="say">${esc(L.intro)}</p><span class="more">Read it</span></div></a></div></section>` : ''}
<section class="idea"><div class="w"><img src="${up}img/thomas.jpg" alt="Thomas at a café table, looking down at his breakfast"><div><p class="say">The best moments of my life have one thing in common. I was actually there for them.</p><p>Painting is how I’m practising that. The videos show how each one gets made. This is where the rest of it lives.</p><a class="more" href="${up}about/">A bit more about me</a></div></div></section>`, each);
  page('thoughts', 'Thoughts', 'Short pieces about noticing, slowing down and starting again.', 'thoughts', up => `<section class="list"><div class="w"><h1>Thoughts</h1><ul>${posts.map(p => `<li><a href="${up}thoughts/${p.slug}/"><div><h2>${esc(p.title)}</h2><small>${niceDate(p.date)}, ${mins(p)}</small></div><p class="say">${esc(p.intro)}</p></a></li>`).join('')}</ul></div></section>`, each);
  page('work', 'Work', 'Thirty paintings, uncovered one at a time.', 'work', () => `<section class="work"><div class="w"><h1>Thirty paintings</h1><p>They stay covered until they’re finished. Until then, here are some of the questions I’m painting my way through.</p><div class="grid">${COVERED.map(([s, q]) => `<figure><canvas data-c="${s}"></canvas><figcaption class="say">${q}</figcaption></figure>`).join('')}</div></div></section>`, 'Want to see each one when it’s uncovered?');
  page('about', 'About', 'Who Thomas is and why he paints.', 'about', up => `<section class="about"><div class="w"><div><h1>Hi, I’m Thomas</h1><div class="tx"><p>I’m 22 and I live in England. So far I’ve detailed cars, worked for Ocado, worked on boats and built a few things on the internet.</p><p>I liked most of it. But I noticed I was always looking at the next thing, and hardly ever at the one in front of me.</p><p>So I’m making thirty paintings by hand, with a brush and a palette knife. Each one starts with a thought about life. I film the making, and I write the thought down here.</p><p>I’m not teaching anything. I’m just a bit further into this than I was yesterday, and you’re welcome to come along.</p></div></div><img src="${up}img/thomas.jpg" alt="Thomas at a café table, looking down at his breakfast"></div></section>`, 'Want the next thought when I write it?');
  for (const p of posts) {
    page('thoughts/' + p.slug, p.title, p.intro, 'thoughts', up => `<article class="post"><div class="top"><canvas class="flow" data-s="${p.seed + 14}" data-m="side"></canvas><div class="w"><h1>${esc(p.title)}</h1><small>${niceDate(p.date)}, ${mins(p)}</small></div></div><div class="body">${bodyHtml(p.body, up)}</div></article>`, each);
    const k = `thoughts/${p.slug}/index.html`;             // one folder deeper than the rest
    out[k] = out[k].replaceAll('"../', '"../../');
  }
  return out;
}
