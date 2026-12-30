# thomas lrw

The site. Plain files, no services behind it.

- `write/` is the writing page. It publishes posts by saving to this repo.
- `posts/` holds the words. Don't put drafts here, because this repo is public.
- `posts/_now.md` is the little card on the home page, one "Label: text" per line.
- `posts/_about.md` is the About page. Each `##` heading is a section with one photo.
- `build.js` turns posts into pages. The words on the home page live in it too.
- After changing `build.js` or a post by hand, run `node build-local.mjs`.
