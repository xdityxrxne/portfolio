# Aditya Rane, portfolio

Static site built with [Astro](https://astro.build). Live at https://adityamaheshrane.vercel.app.

## Run it

```bash
npm install
npm run dev       # http://localhost:4321
npm test          # unit tests for the demo logic
npm run check     # type checks
npm run build     # writes dist/
```

Needs Node 22.23.4 or newer.

## Change the content

- `src/data/site.ts` holds results, project cards, experience, education, research, awards, writing, skills and links.
- `src/pages/work/*.astro` holds the case studies.
- `src/pages/outside-work.astro` holds the personal page. Its photos are in `src/assets/life`.
- `src/styles/global.css` holds every colour, as CSS variables.
- `public/Resume_Aditya_Rane.pdf` is the résumé. Replace the file and keep the name.
- `PUBLIC_CONTACT_EMAIL` sets the contact email. Put it in `.env` locally and in Vercel under
  Settings, Environment Variables. While it is empty the site points people to LinkedIn.

## Demos

All demo data is invented by seeded code in `src/lib`. None of it is sampled or altered from real data.
Every demo and chart carries `DEMO_LABEL` from `site.ts`. Card screenshots in `src/assets/shots` have all figures removed.

- `prospects.ts`: weighted scoring of made-up advertisers.
- `clv.ts`: BG/NBD and Gamma-Gamma, fitted on invented guests and scored on a later year.
- `segments.ts`: data-triggered preprocessing and k-means, running in the browser.
- `weather.ts`: simulated weather with the trigger rules from the published case study.

## Deploy

Vercel builds every push. `main` goes to production; any other branch gets a preview URL.
`vercel.json` sets the framework, build command and output folder.
