# Betty Makau: portfolio

An explorable 3D "data world" built with TypeScript, Three.js and Vite. Six stations (the Warehouse,
the Pipeline, the Dashboard Wall, the App District, the Timeline Road and the Gateway) are joined by
pipes with data flowing through them. Visitors take a guided tour with Byte the guide bot, and each
stop opens a side panel. There's also a plain one-page summary for recruiters (`profile.html`).

## Run it locally

```bash
npm install
npm run dev        # opens http://localhost:5173
```

## Edit the content

- **Almost all text and data:** `src/content.ts` (tour stops and Byte's lines, repos, toolkit,
  production examples, work highlights, journey, and the sample data on the dashboard wall)
- **Panel layout and the intro text:** `index.html`
- **Recruiter one-page summary:** `profile.html`
- **The 3D world (stations, camera angles, colours):** `src/world.ts`
- **Your domain (for SEO tags, sitemap and robots.txt):** `SITE_URL` at the top of `vite.config.ts`

## Navigation

- Start the tour, then use the arrows, the ← → keys, or scroll over the world
- Click a station label or platform to fly there, or a building in the App District to open its repo
- `O` shows the whole world, `Esc` closes a panel
- Every stop has its own link, e.g. `/#engineering`, so you can share a specific section

## SEO built in

- Keyword-focused `<title>` and meta description on both pages
- JSON-LD `ProfilePage` / `Person` data (name, alternate name, skills, LinkedIn and GitHub)
- `sitemap.xml` and `robots.txt` generated at build time from `SITE_URL`
- Open Graph image (`public/og-image.png`) for link previews on LinkedIn and WhatsApp
- All panel text is plain HTML in `index.html`, so search engines can read it without running the 3D

After deploying, add the site to Google Search Console and Bing Webmaster Tools and submit `sitemap.xml`.

## Deploy on DigitalOcean App Platform (free static site)

1. Push this folder to a GitHub repository.
2. DigitalOcean → Create → App Platform → GitHub → pick the repo and `main` branch.
3. Build command `npm run build`, output directory `dist`, free static plan.
4. Add your domain under Settings → Domains, then set `SITE_URL` in `vite.config.ts` and push again.

`npm run build:single` makes a self-contained preview in `dist-single/`.
