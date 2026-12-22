# Thanush Manchikanti — Portfolio

A clean, techy personal portfolio with ultra-smooth scrolling. Built from scratch in
React + Vite — no template.

## Stack

- **React + Vite**
- **Lenis** for smooth scrolling (off for reduced-motion users)
- `DotField` (React Bits) in the hero, follows the cursor
- `GlyphField` (src/components) behind contact: a lightweight glyph canvas that scrambles near the cursor

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> dist/
```

## Editing content

All text, projects, links and media live in **`src/content.js`**.

- **Photos / videos:** put files in `public/media/` and set `src: './media/file.png'`
  (`type: 'video'` for clips). Empty `src` shows a labelled placeholder box.
- **Links:** any link with `href: '#'` is hidden until you fill it in.
- **Projects:** the `PROJECTS` rows are still generic. Swap in specific builds.

### Colours

Defined at the top of `src/index.css`: `--cobalt` (hero), `--paper` (work),
`--orange` (about + accents), `--night` (contact).

## Deploy

The build is fully static (`base: './'`), so `dist/` drops straight onto Vercel, Netlify,
GitHub Pages, or any static host.
