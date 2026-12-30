# How it works: the animated walkthrough

A static site that walks through the Soft Power Analytics pipeline in fourteen
scenes. It follows one real event (King Abdullah II's state visit to Beijing,
August 2026) from raw articles to a published finding. Every step has two
layers: a plain caption saying what the step means for the analysis, and a
technical panel saying what actually runs (scripts, tables, models,
thresholds), with a link to the document it comes from.

**Live site: <https://mmorrisj.github.io/SoftPower_Analytics/>**

It is published to GitHub Pages by `.github/workflows/pages.yml`.

## Run it

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

Then, to open the built site in a real browser and check every scene at desktop
and phone sizes, the keyboard, the address options and accessibility:

```bash
npx playwright install chromium
npm run test:browser
```

It leaves a picture of every step in `test-results/pictures/`. On a pull request
the workflow attaches the same pictures to the run.

`npm run build` writes `dist/`, which works from any folder (relative paths
only, no server code, nothing fetched from anywhere else). The 3D libraries load
only when a scene opens. `public/share.png` is the picture shown in link previews.

## What is real and what is not

- **Published figures** live in `src/data/facts.ts`. Each one names the
  document it was copied from, and `src/data/facts.test.ts` checks that the
  figure still appears there word for word. Scenes may only quote numbers that
  are in that file; `src/scenes/scenes.test.ts` enforces it.
- **Illustrative examples** live in `src/data/illustrative.ts`: the single
  headline, the event names, the score and reason, the entity names. The
  repository does not publish per-article data for the case, so these are
  made up to show the shape of the data. They can only be drawn through
  components that add the tag "illustrative example".
- **The dots** are a fixed, made-up sample (`src/data/corpus.ts`) shaped like
  the corpus. Column heights in scene 9 are drawn to the published totals.

## After a pipeline refresh

When the reports or the white paper are regenerated, quoted figures move. The
workflow re-runs the tests when those documents change and fails, naming each
figure that no longer matches. Update the value (and its `find`
phrase, if the wording changed) in `src/data/facts.ts`, run `npm test`, and
commit. If the case itself stops being a good example, the story lives in
`src/scenes/`.

## Layout

| Path | What it holds |
|---|---|
| `src/data/` | Facts, illustrative examples, the sample corpus, and the workflow behind each product line (`products.ts`, checked against the pipeline code) |
| `src/field/` | Where every dot sits in each layout, and the blend between layouts |
| `src/scenes/` | The fourteen scene scripts: steps, captions, panels, cameras, extra drawing |
| `src/scene/` | The 3D stage and the drawing helpers scenes use |
| `src/timeline/` | Playback, easing, and the page address (`?scene=4&t=12`) |
| `src/ui/` | Player, technical panel, transport, landing page, text version |
| `src/theme/` | Colours (checked for colour-blind separation), timings, effects |

## Address options

| Option | Effect |
|---|---|
| `?scene=N` | Open scene N (out-of-range values go to the nearest scene) |
| `&t=S` | Open paused on the step under way S seconds into the scene, shown settled |
| `&low=1` | Low-effects mode (also switches on by itself if the picture is slow, unless the visitor has picked a mode) |
| `&motion=reduce` | No movement: each step appears settled |
| `?text=1` | The whole walkthrough as plain text (`#scene-4` goes to one scene) |

The text version is also what appears if the browser cannot draw the 3D scene.
