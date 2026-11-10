# Oussama Jebri: game designer portfolio

Five game projects, five animated worlds. Choosing a project re-themes the whole site, and the home page "rolls" between them.

## Run it on your computer

1. Install [Node.js](https://nodejs.org) 22 or newer.
2. In this folder: `npm install` (first time only).
3. `npm run dev`, then open http://localhost:5173

Edits to content or code show up in the browser right away.

## Publish it

`npm run build` creates the finished site in `dist/`. Upload that folder to any static host:

- **Netlify** (easiest): drag the `dist` folder onto https://app.netlify.com/drop
- **Cloudflare Pages / Vercel**: build command `npm run build`, output folder `dist`
- **GitHub Pages** at `username.github.io/repo-name/`: build with `BASE=/repo-name/ npm run build` (PowerShell: `$env:BASE='/repo-name/'; npm run build`) so links include the folder name.

Every page is a real HTML file, so links like `/work/dafoor/` work on any host and are readable without JavaScript. `npm run preview` serves the built `dist/` locally at http://localhost:4173 so you can check it before uploading.

## Change the content

| What | Where |
|---|---|
| Name, email, about text, tools | `site/content/site.js` |
| Your CV | put the PDF in `public/cv/`, then set `cv: 'cv/your-file.pdf'` in `site/content/site.js` |
| LinkedIn, itch.io, ArtStation… | add `{ label: 'LinkedIn', href: 'https://…' }` to `links` in `site/content/site.js` |
| A project page | `site/content/projects/<project>.js` |
| Project order | `site/content/index.js` |
| New screenshots | add them to `D:\Portfolio\intake\<project>\media\`, run `npm run media`, then use the file name (without extension) in a `figure` block |
| Gameplay clips | put an `.mp4` in `public/video/` and add `{ t: 'video', src: 'video/name.mp4', poster: 'image-name', caption: '…' }` to a page |

The block types a page can use (paragraphs, figures, galleries, diagrams, charts, tables, demos, video…) are listed in `site/blocks.js`.

## How it's built

- **Vite + plain JavaScript**. Pages are rendered from the content files by `site/render.js` (in dev on each request, at build time to static HTML).
- **three.js** draws the animated world behind each page (`src/worlds/<project>/scene.js`). **GSAP** and **Lenis** handle motion and smooth scrolling.
- Each world also has a page-change cinematic (`transition.js`) and extras for its case page (`page.js`). The playable system demos are in `src/demos/`.
- Colours and fonts per world are design tokens in `src/styles/tokens.css`; world decoration lives in `src/styles/worlds/`.

## Checks

With `npm run dev` (or `npm run preview`) running in another terminal:

- `npm run qa`: every page on desktop, phone and reduced motion, checking console errors, broken images, missing alt text, headings, sideways scrolling and dead internal links.
- `npm run contrast`: WCAG AA contrast of all text on panels, in every world.
- `npm run shot -- http://localhost:5173/work/dafoor/ shots/dafoor --at 0,900`: screenshots through Microsoft Edge.

Add `http://localhost:4173` after `npm run qa` or `npm run contrast` to check the built site instead.

## Accessibility and speed

- The pause button in the header stops all motion; it starts paused for visitors whose system asks for reduced motion.
- Sound is off unless the visitor turns it on.
- Text always sits on solid panels, so it stays readable in every world.
- three.js loads after the page is usable, the resolution adapts to keep the frame rate up, and images are responsive WebP.

## Credits

Third-party models, fonts and libraries are listed on the site's `/credits/` page.
