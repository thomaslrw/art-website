// The writing page. It talks straight to GitHub from this browser: nothing sits in between.
import { buildSite, readPost, writePost, bodyHtml, aboutHtml, niceDate } from '../build.js';
const REPO = 'thomaslrw/art-website', BRANCH = 'main', API = `https://api.github.com/repos/${REPO}`;
const $ = s => document.querySelector(s);
const store = { get: k => { try { return localStorage.getItem('art-' + k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem('art-' + k) : localStorage.setItem('art-' + k, v); return true; } catch { return false; } } };
let key = store.get('key'), posts = [], cur = null, photos = {}, timer, busy = false, sure = 0;

const say = (m, link) => { const o = $('#say'); o.textContent = m; if (link) { const a = document.createElement('a'); a.href = link; a.textContent = ' See it'; o.append(a); } o.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => o.classList.remove('on'), link ? 12000 : 5000); };
async function gh(path, opt = {}) {
  const r = await fetch(API + path, { ...opt, cache: 'no-store', headers: { Authorization: `Bearer ${key}`, Accept: 'application/vnd.github+json', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) { const e = new Error({ 401: 'GitHub didn’t accept your key. It may have expired.', 403: 'Your key isn’t allowed to change this site. Check it has Contents set to Read and write.', 404: 'Your key can’t see the art-website repo.' }[r.status] || `GitHub said no (${r.status}).`); e.status = r.status; throw e; }
  return r.json();
}
const post = (path, body) => gh(path, { method: 'POST', body: JSON.stringify(body) });
const text64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

async function snapshot() {                       // the site exactly as GitHub has it now
  const head = (await gh(`/git/ref/heads/${BRANCH}`)).object.sha;
  const tree = (await gh(`/git/commits/${head}`)).tree.sha;
  const files = (await gh(`/git/trees/${tree}?recursive=1`)).tree.filter(f => f.type === 'blob');
  const list = await Promise.all(files.filter(f => /^posts\/[\w-]+\.md$/.test(f.path)).map(async f => readPost(f.path.slice(6, -3), text64((await gh(`/git/blobs/${f.sha}`)).content))));
  return { head, tree, files, list };
}
async function commit(change, message, pics = {}) {
  for (let go = 0; ; go++) {
    const s = await snapshot(), next = change(s.list), pages = buildSite(next), tree = [];
    const put = (path, content) => tree.push({ path, mode: '100644', type: 'blob', content });
    for (const [f, h] of Object.entries(pages)) put(f, h);
    for (const p of next) put(`posts/${p.slug}.md`, writePost(p));
    for (const f of s.files) if ((/^posts\/[\w-]+\.md$/.test(f.path) && !next.some(p => `posts/${p.slug}.md` === f.path)) || (/^thoughts\/[\w-]+\/index\.html$/.test(f.path) && !pages[f.path])) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
    for (const [name, data] of Object.entries(pics)) tree.push({ path: 'img/posts/' + name, mode: '100644', type: 'blob', sha: (await post('/git/blobs', { content: data.split(',')[1], encoding: 'base64' })).sha });
    const t = await post('/git/trees', { base_tree: s.tree, tree });
    const c = await post('/git/commits', { message, tree: t.sha, parents: [s.head] });
    try { await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) }); posts = next; return; }
    catch (e) { if (e.status !== 422 || go) throw e; }   // someone else saved first: try once more on top of theirs
  }
}
/* ---- the editor ---- */
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const F = ['title', 'intro', 'date', 'body'];
const grow = () => document.querySelectorAll('textarea').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
const show = id => { for (const s of ['login', 'edit', 'see', 'list']) $('#' + s).hidden = s !== id; $('#b-see').setAttribute('aria-pressed', id === 'see'); $('#bar').hidden = id === 'login'; if (id === 'edit') grow(); else scrollTo(0, 0); };
const read = () => { for (const f of F) cur[f] = $('#' + f).value; for (const f of ['title', 'intro']) cur[f] = cur[f].replace(/\s*\n\s*/g, ' ').trim(); };
const keep = () => { read(); const ok = store.set('draft', JSON.stringify({ cur, photos })); $('#saved').textContent = ok ? 'Draft saved on this device' : 'Draft too big to save here. Publish or copy it before you leave.'; };
function open(p, pics = {}) { cur = p; photos = pics; for (const f of F) $('#' + f).value = p[f]; const own = p.slug.startsWith('_'); $('#b-del').hidden = !p.live || own; $('#tools label').hidden = $('#b-copy').hidden = own; $('#intro').hidden = $('#tools').hidden = p.slug === '_now'; $('#b-go').textContent = p.live ? 'Update' : 'Publish'; $('#saved').textContent = ''; show('edit'); }
const blank = () => ({ slug: '', title: '', intro: '', date: today(), seed: +(6.2 + Math.random() * 2.4).toFixed(2), body: '', live: false });
const dirty = () => { const p = posts.find(x => x.slug === cur?.slug); read(); return cur.live ? !p || F.some(f => p[f] !== cur[f]) : !!(cur.title || cur.body.trim()); };
function leave(next) { if (dirty() && Date.now() - sure > 5000) { sure = Date.now(); return say('You’ve got changes that aren’t published. Tap again to leave them.'); } sure = 0; store.set('draft', null); next(); }
function drawList() { const u = $('#list ul'), first = p => p.slug.startsWith('_'); u.replaceChildren(...[...posts].sort((a, b) => first(b) - first(a) || b.date.localeCompare(a.date)).map(p => { const li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small'); b.textContent = p.slug === '_about' ? 'About page' : p.title; s.textContent = p.slug === '_about' ? p.title : first(p) ? 'The little card on your home page' : niceDate(p.date); b.append(s); b.onclick = () => open({ ...p, live: true }); li.append(b); return li; })); show('list'); }
F.forEach(f => $('#' + f).addEventListener('input', () => { grow(); clearTimeout(timer); timer = setTimeout(keep, 500); }));
const wrap = (a, b, hint) => { const t = $('#body'), s = t.selectionStart, e = t.selectionEnd, x = t.value.slice(s, e) || hint; t.focus(); t.setRangeText(a + x + b, s, e, 'end'); if (s === e) t.setSelectionRange(s + a.length, s + a.length + x.length); t.dispatchEvent(new Event('input')); };
const block = x => { const t = $('#body'), s = t.selectionEnd, before = t.value.slice(0, s), after = t.value.slice(s); t.setRangeText((before.trim() ? '\n\n' : '') + x + (after.trim() ? '\n\n' : ''), s, s, 'end'); t.dispatchEvent(new Event('input')); };
$('#t-it').onclick = () => wrap('*', '*', 'words'); $('#t-link').onclick = () => wrap('[', '](https://)', 'words');
$('#t-big').onclick = () => { const t = $('#body'); if (t.selectionStart !== t.selectionEnd) wrap('! ', '', ''); else block('! The line you want people to remember'); };
$('#t-head').onclick = () => block('## Your heading');
$('#t-pic').onclick = () => $('#file').click();
$('#file').onchange = async e => {                // shrinks the photo, which also strips its location data
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const name = `${Date.now().toString(36)}.jpg`; photos[name] = c.toDataURL('image/jpeg', .85); block(`![](${name})`); say('Photo added. Put a caption between the [ ] if you want one.'); }
  catch { say('This browser can’t open that photo. Try a JPEG.'); }
};
$('#b-see').onclick = () => { if (!$('#see').hidden) return show('edit'); if (!cur) return; read(); const h = document.createElement('h1'); h.textContent = cur.title || 'Untitled'; const pic = n => photos[n] || '../img/posts/' + n, isAbout = cur.slug === '_about'; $('#see .body').innerHTML = (isAbout ? aboutHtml : bodyHtml)(cur.body, '../', pic); if (isAbout && cur.intro) { const l = document.createElement('p'); l.textContent = cur.intro; $('#see .body').prepend(l); } $('#see .body').prepend(h); show('see'); };
$('#b-new').onclick = () => cur ? leave(() => open(blank())) : open(blank()); $('#b-list').onclick = () => cur ? leave(() => { cur = null; drawList(); }) : drawList();
$('#b-copy').onclick = async () => { read(); const html = bodyHtml(cur.body, '../', n => new URL('../img/posts/' + n, location).href), txt = cur.body.replace(/^! /gm, '');
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([txt], { type: 'text/plain' }) })]); say('Copied. Paste it into a new Substack post.'); } catch { try { await navigator.clipboard.writeText(txt); say('Copied as plain text.'); } catch { say('This browser blocked copying.'); } } };
const work = async (label, fn) => { if (busy) return; busy = true; const b = $('#b-go'), was = b.textContent; b.disabled = true; b.textContent = label; try { await fn(); } catch (e) { b.textContent = was; say(e.message === 'Failed to fetch' ? 'Couldn’t reach GitHub. Your draft is safe, so try again.' : e.message); } b.disabled = false; busy = false; };
$('#b-go').onclick = () => { if (!cur) return say('Open a post first.'); read();
  if (!cur.title || !cur.body.trim()) return say('It needs a title and some words first.'); if (!cur.date) cur.date = today(); if (!cur.intro && !cur.slug.startsWith('_')) return say('Add the one line under the title. It shows on your home page.');
  work('Sending', async () => { const p = { ...cur }; const used = Object.fromEntries(Object.entries(photos).filter(([n]) => p.body.includes(`(${n})`)));
    if (!p.slug) { const base = p.title.toLowerCase().normalize('NFKD').replace(/[’'\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'post'; const have = (await snapshot()).list.map(x => x.slug); let s = base, i = 2; while (have.includes(s)) s = `${base}-${i++}`; p.slug = s; }
    const { live, ...clean } = p; await commit(l => [...l.filter(x => x.slug !== p.slug), clean], `${live ? 'Update' : 'Publish'}: ${p.title}`, used);
    store.set('draft', null); open({ ...p, live: true }); say('Done. It’ll be live in a minute or two.', p.slug === '_now' ? '../' : p.slug === '_about' ? '../about/' : `../thoughts/${p.slug}/`); }); };
$('#b-del').onclick = () => { if (Date.now() - sure > 5000) { sure = Date.now(); return say('Tap delete again to take this post off your site.'); } sure = 0; const { slug, title } = cur; work('Deleting', async () => { await commit(l => l.filter(x => x.slug !== slug), `Remove: ${title}`); store.set('draft', null); cur = null; $('#b-go').textContent = 'Publish'; drawList(); say('Deleted.'); }); };
$('#b-out').onclick = () => { store.set('key', null); location.reload(); };
async function start() { try { posts = (await snapshot()).list; } catch (e) { $('#login-msg').textContent = e.message === 'Failed to fetch' ? 'Couldn’t reach GitHub. Check your internet and try again.' : e.message; return show('login'); }
  let d = null; try { d = JSON.parse(store.get('draft')); } catch {} if (d?.cur) { open(d.cur, d.photos || {}); say('Picked up where you left off.'); } else open(blank()); }
$('#login form').onsubmit = e => { e.preventDefault(); key = $('#key').value.trim(); $('#key').value = ''; $('#login-msg').textContent = 'Checking…'; start().then(() => { if ($('#login').hidden) store.set('key', key); }); };
key ? start() : show('login');
