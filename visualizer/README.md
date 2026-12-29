# How it works: the animated walkthrough

A static site that walks through the Soft Power Analytics pipeline in ten
scenes. It follows one real event (King Abdullah II's state visit to Beijing,
August 2026) from raw articles to a published finding. Every step has two
layers: a plain caption saying what the step means for the analysis, and a
technical panel saying what actually runs (scripts, tables, models,
thresholds), with a link to the document it comes from.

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

`npm run build` writes `dist/`, which works from any folder (relative paths
only, no server code, no network requests at run time).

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
| `src/data/` | Facts, illustrative examples, the sample corpus |
| `src/field/` | Where every dot sits in each layout, and the blend between layouts |
| `src/scenes/` | The ten scene scripts: steps, captions, panels, cameras, extra drawing |
| `src/scene/` | The 3D stage and the drawing helpers scenes use |
| `src/timeline/` | Playback, easing, and the page address (`?scene=4&t=12`) |
| `src/ui/` | Player, technical panel, transport, landing page, text version |
| `src/theme/` | Colours (checked for colour-blind separation), timings, effects |

## Address options

| Option | Effect |
|---|---|
| `?scene=N` | Open scene N (out-of-range values go to the nearest scene) |
| `&t=S` | Open paused on the step under way S seconds into the scene, shown settled |
| `&low=1` | Low-effects mode (also switches on by itself if the picture is slow) |
| `&motion=reduce` | No movement: each step appears settled |
| `?text=1` | The whole walkthrough as plain text |

The text version is also what appears if the browser cannot draw the 3D scene.
