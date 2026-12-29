# thomas lrw

The site. Plain files, no services behind it.

- `write/` is the writing page. It publishes posts by saving to this repo.
- `posts/` holds the words. Don't put drafts here, because this repo is public.
- `build.js` turns posts into pages. The words on the home, work and about pages live in it too.
- After changing `build.js` or a post by hand, run `node build-local.mjs`.
