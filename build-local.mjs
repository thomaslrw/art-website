// node build-local.mjs : rebuilds every page from posts/*.md
import fs from 'node:fs'; import { buildSite, readPost } from './build.js';
const posts = (fs.existsSync('posts') ? fs.readdirSync('posts') : []).filter(f => f.endsWith('.md')).map(f => readPost(f.slice(0, -3), fs.readFileSync('posts/' + f, 'utf8')));
for (const [f, h] of Object.entries(buildSite(posts))) { const d = f.split('/').slice(0, -1).join('/'); if (d) fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(f, h); }
console.log(posts.length, 'posts');
