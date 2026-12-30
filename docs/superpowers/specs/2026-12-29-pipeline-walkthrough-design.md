# Animated walkthrough of Soft Power Analytics: design

## Intent

A public GitHub Pages site for this repository that shows, as an animated 3D sequence with
written captions (no audio), how Soft Power Analytics turns raw news documents into events, entities, corrected
influence measures and reports. It must work on two levels at once:

- **Substantive:** what each stage means for the analysis, and what the tool actually found.
- **Technical:** what runs at each stage: the script, the model, the thresholds, the tables.

A visitor who has never seen the tool should leave understanding both why the corrected numbers
can be trusted and how they are produced.

## Goals

- One guided story that follows a real case from the corpus through every stage.
- Every step shows a plain caption (substance) and a technical panel (mechanism) together.
- Dynamic and good-looking: motion carries the explanation, not decoration.
- Looks like a sibling of VizTransformers and AgentSwarmViz (same stack, palette and controls).
- Every figure on screen is a published one from this repository, with its source named.
- Static site, no backend, no outside requests, deployed by GitHub Actions to Pages.

## Non-goals

- No live data, no database or API access, no login.
- No change to `client/`, `server/` or the pipeline.
- Not an operator runbook: `docs/PIPELINE_REFRESH_RUNBOOK.md` stays the source for stage order
  when running a refresh. The site links to it.
- Not a phone-first design. It must be usable on a phone, but it is laid out for a laptop.

## Anti-goals

- A flat architecture diagram with moving dots. The pipeline must be shown doing its work.
- Invented numbers presented as findings.
- Point clouds presented as real embeddings. Layouts are illustrative and labelled as such.
- A site that drifts from the docs: a figure that no longer appears in its cited source should
  fail a test.

## Constraints

- GitHub Pages serves the site under `/SoftPower_Analytics/`, so the build uses a relative base.
- Pages must be switched to "GitHub Actions" as its source once, by the repository owner, in
  Settings > Pages. The workflow file says so in a comment.
- The reports carry a scope note (AI-assisted products from open-source media, not intelligence
  community products). The site repeats it on the landing page and the final scene.
- Figures come from two documents with different "as of" dates: the white paper (about 765K
  documents, about 11K canonical events, about 13.5K entities) and the reports (window
  2024-08-01 to 2026-08-31). Each figure is shown with the document it came from.

## Approaches considered

1. **One story, two layers per step (chosen).** A single sequence follows one real case through
   all stages, with caption and technical panel side by side. Most scripting, but it keeps the
   link between a mechanism and the finding it makes possible. Chosen by the owner.
2. **Two tracks** ("How it works" and "What it finds"). Easier to build and skip around, but
   separates the method from the result it justifies.
3. **Free-explore 3D map.** Most interactive, but nothing guides a first-time visitor and it
   reads as a diagram.

## The story

The case is **King Abdullah II's state visit to Beijing, August 2026**, as recorded in
`docs/reports/china/report.md` and `docs/reports/README.md`: 24 reported bilateral agreements;
China to Jordan rising from 118 to 705 corroborated documents in a month; Jordan passing Saudi
Arabia to become China's third recipient (2,607 against 2,511 in-window); China's strongest
month of 2026 (1,214 corroborated documents, up 61% on July's 753).

Ten scenes. Each has three to six steps; the whole runs about six to eight minutes.

| # | Scene | Substance (caption layer) | Mechanism (technical panel) |
|---|---|---|---|
| 1 | Ingest and the salience gate | Most news is not about soft power; the tool keeps only what is. | `atom_pipeline.py` / `dsr.py`; salience model call; `documents` table |
| 2 | Extraction | One article becomes structured facts: category, who acts on whom, where, a named event. | Extraction prompt; fields written; 4 categories, 5 initiators, 19 recipients |
| 3 | Embedding | Articles that mean the same thing end up near each other. | `nomic-embed-text-v1.5`, 768 dimensions, pgvector, HNSW |
| 4 | Daily clustering | Many articles about one visit on one day are one event, not many. | `batch_cluster_events.py`; DBSCAN, eps 0.15 cosine, min_samples 1; `event_clusters` |
| 5 | LLM deconfliction | A model checks each cluster: same event, or two that only sound alike? | `llm_deconflict_clusters.py`; `canonical_events`, `daily_event_mentions`; Batch API |
| 6 | Linking across days | The visit is announced, happens and is followed up: one event over many days. | `consolidate_all_events.py` cosine >= 0.85; LLM validation; `merge_canonical_events.py`; `master_event_id` |
| 7 | Materiality | Not all events matter equally; each gets a 1 to 10 score with a written reason. | Score anchors and dollar bands; observed range 2 to 9, mean near 4.7 |
| 8 | Entities and relationships | Who was involved, and how they connect. | 5 entity types, 14 roles, 9 relationship types; cosine >= 0.88; co-occurrence graph |
| 9 | Provenance and corroboration | Raw volume lies: remove each actor's own state media and the ranking inverts. | `source_geofocus`; gate of >= 50% third-party coverage from >= 3 outlets; the four-actor table |
| 10 | What comes out | Two ways out of the same data sources: a fixed report workflow, and an agent that decides which sources each question needs. Both trace back to articles. | The 12-stage report workflow; the agent's tool loop and doctrine tools (`agent/README.md`); report verification (57 findings, 0 refuted, 14 revised) |

Scene 9 is the peak of the story. It shows the four actors' raw bars (Iran 85,595; Turkey
44,375; China 31,664; Russia 27,943) and then the self-reported share draining away to leave
corroborated volume (Turkey 37,636; China 27,219; Russia 25,489; Iran 14,376), with the note,
taken from the reports, that the self-report ratio is only a real signal where an actor's
domestic outlets are in the corpus.

## Real figures and illustrative detail

The repository publishes aggregate figures for the case (24 agreements, 118 to 705 documents,
2,607 against 2,511, 1,214 documents) but no per-article detail: no article text, extracted
fields, daily cluster sizes, dates of each phase, materiality score or entity list for the visit.

So the site has two classes of content, kept visibly apart (builder's call, pending the owner):

- **Published figures**, shown with their source document. These are the only numbers presented
  as findings.
- **Illustrative detail** in scenes 2 to 8: a made-up example headline, example extracted fields,
  example cluster names, an example score and reason, and example entities, written to be
  plausible for the case and consistent with the taxonomy. Every such item carries a visible
  "illustrative example" tag, and none is given as a count or statistic about the corpus.

If the owner later supplies a real export for the case, it replaces the illustrative items
without changing the scenes.

## What the visitor sees

```
+--------------------------------------------------------------------------+
| Soft Power Analytics: how it works        [scene picker 1..10] [effects] |
|                                                                          |
|                                             +--------------------------+ |
|            3D scene (full window)           | 4. Daily clustering      | |
|       particles = documents, moving         | script  batch_cluster_.. | |
|       between layouts as the story runs     | method  DBSCAN eps 0.15  | |
|                                             | writes  event_clusters   | |
|                                             | source  White paper s.. | |
|                                             +--------------------------+ |
|                                                                          |
|     "Fifty articles about one visit on one day are one event."           |
|                 [ |< ]  [ play / pause ]  [ >| ]   ●●●○○○                |
+--------------------------------------------------------------------------+
```

- **Landing page:** title, two-sentence description, the scope note, a "Start" button and the
  list of ten scenes.
- **Player:** full-window 3D scene; caption at the bottom; technical panel on the right, which
  can be hidden; transport with play/pause, previous and next step, and a dot for each step.
- **Keys:** space plays and pauses; left and right arrows move between steps.
- **Links:** `?scene=4` opens a scene, `&t=12.5` a time, `&low=1` low-effects mode,
  `&motion=reduce` reduced motion. Reduced motion also follows the system setting and shows
  each step settled, without flight.
- **No WebGL:** a plain page listing each scene's captions and panels as text.
- **Narrow windows:** the panel moves below the caption and starts collapsed.

## The central visual idea

One field of about 2,000 particles persists across all ten scenes. Each particle is a document.
Each scene gives every particle a target position, colour and size; moving between scenes and
steps interpolates between them. So the same dots that stream in during scene 1 are the ones
thinned by the salience gate, scattered into meaning-space in scene 3, pulled into clusters in
scene 4, stacked along a time axis in scene 6, and sorted into self-reported and third-party in
scene 9. A highlighted subset (the Abdullah visit's articles) keeps one colour throughout so the
case can be followed by eye.

Around the particles, each scene adds a small number of extra forms: a gate plane, an opened
"document card", cluster hulls, a time axis with linking arcs, score rings, an entity graph,
bars for the four actors. Colour is never the only cue; each hue is paired with a shape or label.

The picture at any moment depends only on the scene and the time `t`, so scrubbing, deep links
and tests are exact.

## How it is built

These are the builder's calls unless marked; the owner handed over the how apart from allowing
three.js.

- **Where:** a new top-level `visualizer/`, separate from `client/`.
- **Stack:** Vite, TypeScript, React, three.js through React Three Fiber, with drei and
  postprocessing for bloom. The same stack and major versions as VizTransformers, so the three
  sites can share habits. three.js is used because the subject is points in an embedding space.
- **Reuse:** the timeline (playback clock, steps, camera moves, easing, reduced motion), label
  projection and separation, theme tokens and palette approach, transport and caption
  components are adapted from `mmorrisj/VizTransformers` (the owner's own code). Where it and
  AgentSwarmViz differ, VizTransformers wins. The palette
  keeps its Okabe-Ito base; hue names are redefined for this subject (document, case, event,
  entity, self-reported, third-party).
- **Scene script format:** as in VizTransformers: a scene has a title, principle, duration,
  steps (`at`, `caption`, `camera`, `panel`), a `Scene` component drawn from `t`, and labels.
  The panel gains a `source` field naming the repository document a fact came from.
- **Particles:** one instanced mesh. Layouts are pure functions from a seeded random generator,
  so they are the same on every load.
- **Facts:** every number shown lives in one `facts.ts`, each with its value as printed, the
  path of the document it came from, and that document's "as of" label. A test reads the cited
  file from the repository and fails if the printed value no longer appears in it. Illustrative
  items live in a separate file and are typed so they cannot be shown without their tag.
- **Staying in step with the reports (builder's call):** the site follows the docs, not a pinned
  snapshot. The Pages workflow also runs when `docs/reports/**` or the white paper changes, so a
  refresh that changes a cited figure fails the facts test at once (the live site stays as it
  was) and names the figure to update. Step 8 of `docs/PIPELINE_REFRESH_RUNBOOK.md` gains one
  line saying to update `visualizer/src/data/facts.ts`.
- **Clustering threshold:** the site cites eps 0.15 from the white paper and the script default,
  not the older values in `shared/config/config.yaml`.
- **Tests (vitest):** timeline and step logic, layout determinism, every scene's subjects in
  camera view when a step settles, palette contrast and colour-blind separation, the facts
  check above.
- **Low-effects mode:** fewer particles, no bloom; chosen by the visitor or switched on
  automatically if the frame rate stays low.
- **Deploy:** `.github/workflows/pages.yml`, modelled on VizTransformers: on pushes to `main`
  that touch `visualizer/**` or the workflow, and by hand; runs tests, builds, uploads
  `visualizer/dist`, deploys. Existing workflows are left alone.
- **Docs:** a short `visualizer/README.md`; a link from the main `README.md` and
  `docs/INDEX.md`.

## Left to the builder

- Exact wording of captions and panels, within the table above and the cited documents.
- Camera paths, timings, particle counts and the look of each extra form.
- Which VizTransformers files are copied as they are and which are rewritten.
- How the landing page is styled.

## Done means

- All ten scenes play from start to finish with caption and panel on every step.
- `npm test` and `npm run build` pass in `visualizer/`.
- Screenshots of every scene, at laptop and phone widths, have been looked at.
- The Pages workflow is in place; the site goes live once the owner sets the Pages source.
