# Pipeline Walkthrough Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static, animated 3D site in `visualizer/` that follows one real case through all ten stages of Soft Power Analytics, with a caption and a technical panel on every step, deployed to GitHub Pages.

**Architecture:** A Vite + React + React Three Fiber app whose shell (timeline, camera, labels, transport, theme) is adapted from `mmorrisj/VizTransformers` (cloned read-only at `/home/user/mmorrisj/viztransformers/visualizer`, called **VT** below). One instanced particle field of synthetic "documents" persists across ten scene scripts; each scene supplies keyframed layouts and the field interpolates between them as a pure function of `(scene, t)`. Published figures live in one facts file checked against the repository's docs by a test.

**Tech Stack:** Node 22, Vite 8, TypeScript, React 19, three 0.187, @react-three/fiber 9, drei 10, @react-three/postprocessing 3, zustand 5, vitest 5 (the versions in VT's `package.json`).

**Spec:** `docs/superpowers/specs/2026-12-29-pipeline-walkthrough-design.md`

## Global Constraints

- Everything lives under `visualizer/`; do not touch `client/`, `server/`, `services/` or existing workflows.
- Vite `base: './'`. No outside requests at run time: no CDN, no web fonts, no analytics.
- Every number shown as a finding comes from `src/data/facts.ts` and is rendered with its source. No numeric literal for a finding in a scene file.
- Every illustrative item is rendered through `<Illustrative>` so it carries the visible tag "illustrative example".
- Colours come only from `src/theme/palette.ts`. Colour is never the only cue.
- The picture depends only on `(sceneId, t)` and the effects mode. No `Math.random()` at render time; use the seeded generator.
- Captions are text only; no audio.
- Clustering threshold cited is eps 0.15 (white paper), not the values in `shared/config/config.yaml`.
- The scope note (verbatim from `docs/reports/README.md`): "These are AI-assisted analytical products generated from open-source media with automated verification. They are not intelligence community products and do not represent IC tradecraft or review standards."
- Commit after each task with the repository's attribution trailer. Run `npm test` and `npm run build` in `visualizer/` before each commit.

## Review Focus

1. **A cited doc is refreshed and a figure changes.** Expected: the facts test fails and names the figure and file. (Task 2)
2. **Deep link out of range** (`?scene=99`, `?scene=abc`, `&t=-5`, `&t=9999`). Expected: nearest valid scene and clamped time, never a blank page. (Task 1)
3. **No WebGL, or WebGL context lost.** Expected: the text version of every scene, not an empty canvas. (Task 8)
4. **Narrow window (360 px) and very wide window.** Expected: caption, panel and transport never overlap or leave the window; every step's subjects stay in view. (Tasks 4 to 8)
5. **Reduced motion and jumping between scenes out of order.** Expected: each step shows settled; jumping from scene 2 to scene 9 shows scene 9's correct layout with no stale state from the scene left. (Task 3)

---

## File Structure

```
visualizer/
  index.html  package.json  tsconfig.json  vite.config.ts  README.md
  src/
    main.tsx  App.tsx  styles.css
    theme/      palette.ts colourVision.ts effects.ts sizes.ts timings.ts tokens.css index.ts (+ palette.test.ts)
    timeline/   playback.ts steps.ts camera.ts easing.ts reducedMotion.ts usePlaybackClock.ts address.ts (+ tests)
    data/       facts.ts facts.test.ts illustrative.ts corpus.ts corpus.test.ts rng.ts
    field/      layouts.ts layouts.test.ts blend.ts blend.test.ts ParticleField.tsx
    scene/      Stage.tsx parts.tsx labels/* (from VT)
    scenes/     types.ts index.ts scenes.test.ts s01-ingest.tsx … s10-outputs.tsx
    ui/         LandingPage.tsx Player.tsx Transport.tsx CaptionPanel.tsx TechPanel.tsx Illustrative.tsx
                ScenePicker.tsx EffectsToggle.tsx NoWebGL.tsx TextVersion.tsx
.github/workflows/pages.yml
```

---

### Task 1: Scaffold and shell

**Files:**
- Create: `visualizer/{index.html,package.json,tsconfig.json,vite.config.ts}`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, all of `src/theme/`, `src/timeline/`, `src/scene/Stage.tsx`, `src/scene/labels/`, `src/scenes/types.ts`, `src/scenes/index.ts`, `src/ui/{Player,Transport,CaptionPanel,TechPanel,ScenePicker,EffectsToggle}.tsx`
- Test: `src/timeline/*.test.ts`, `src/timeline/address.test.ts`, `src/theme/palette.test.ts`, `src/scene/labels/separateLabels.test.ts`

**Interfaces:**
- Produces, in `src/scenes/types.ts` (VT's `lessons/types.ts` with these changes):
  ```ts
  export interface Panel { title: string; rows?: readonly (readonly [string, string])[]; code?: string; note?: string;
    /** Repository path the facts in this panel come from, shown as "Source: …". */ source?: string; }
  export interface Step { id: string; at: number; caption: string; camera?: CameraPose; panel: Panel; subjects?: readonly Vec3[];
    /** Layout the particle field has settled into by the end of this step. */ layout: LayoutId; }
  export interface SceneScript { id: string; /** 1..10 */ number: number; title: string; principle: string; summary: string;
    duration: number; steps: readonly Step[]; Extras: ComponentType<{ t: number }>; labels: (t: number) => readonly SceneLabel[]; }
  ```
  `LayoutId` is declared in `types.ts` as a string union listed in Task 3.
- Produces, in `src/timeline/address.ts`:
  `readAddress(search: string, sceneCount: number): { scene: number | null; t: number; low: boolean; motion: 'reduce' | null }` and `writeAddress(scene: number, t: number): string`.
- Produces: `palette` with hues `document`, `caseDoc`, `event`, `entity`, `selfReported`, `thirdParty` (Okabe-Ito values from VT's palette: `#78C6FF`, `#F0E442`, `#12A678`, `#D98BB9`, `#E69F00`, `#56B4E9`) and VT's neutrals unchanged.

- [ ] **Step 1:** Copy VT's `package.json` (rename to `softpower-walkthrough`), `tsconfig.json`, `vite.config.ts`, `index.html` (title "Soft Power Analytics: how it works"), `theme/`, `timeline/`, `scene/Stage.tsx`, `scene/labels/`, `ui/{Transport,CaptionPanel,PanelCard,EffectsToggle,LessonPicker,LessonPlayer}.tsx` and their tests. Rename `PanelCard`→`TechPanel`, `LessonPicker`→`ScenePicker`, `LessonPlayer`→`Player`, "lesson"→"scene" throughout. Run `npm install`.
- [ ] **Step 2:** Write `address.test.ts`: `readAddress('?scene=4&t=12.5',10)` → `{scene:4,t:12.5,low:false,motion:null}`; `'?scene=99'` → scene 10; `'?scene=0'` and `'?scene=abc'` → scene 1; `'?t=-5'` → t 0; `''` → scene null; `'?low=1&motion=reduce'` → `low:true, motion:'reduce'`. Run: expect FAIL (module missing).
- [ ] **Step 3:** Implement `address.ts`. `Player` clamps `t` to the scene's duration. Run tests: PASS.
- [ ] **Step 4:** Update `palette.ts` hues as above; keep `palette.test.ts` passing (pairwise colour-blind separation for the six hues).
- [ ] **Step 5:** Add `TechPanel` source line and a hide/show button (state kept in `Player`). `src/scenes/index.ts` exports `scenes: readonly SceneScript[]` with one placeholder scene so the app runs. `Player` keeps one `<Stage>` mounted across scene changes and advances to the next scene when a scene ends.
- [ ] **Step 6:** Run `npm test && npm run build`. Expected: all pass, `dist/` written.
- [ ] **Step 7:** Commit: "Scaffold walkthrough visualizer shell".

### Task 2: Facts and illustrative content

**Files:**
- Create: `src/data/facts.ts`, `src/data/illustrative.ts`, `src/ui/Illustrative.tsx`
- Test: `src/data/facts.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface Fact { /** Exactly as printed in the source. */ value: string; label: string; source: string; asOf: string; }
  export const facts: Record<FactId, Fact>;
  export function fact(id: FactId): Fact;
  ```
  `source` is a path from the repository root. `asOf` is `"White paper v6.1"` or `"Reports, window to 2026-08-31"`.
- `FactId`s and values. From `docs/reports/README.md`: `rawIran 85,595`, `rawTurkey 44,375`, `rawChina 31,664`, `rawRussia 27,943`, `corTurkey 37,636`, `corChina 27,219`, `corRussia 25,489`, `corIran 14,376`, `selfIran 0.83`, `iranOutlets 82`. From `docs/reports/china/report.md`: `agreements 24`, `jordanBefore 118`, `jordanAfter 705`, `jordanTotal 2,607`, `saudiTotal 2,511`, `chinaAugust 1,214`, `chinaJuly 753`, `potashStake 28%`. From `docs/Soft_Power_Analytics_White_Paper.md`: `documents ~765K`, `events ~11K`, `entities ~13.5K`, `embeddings 659K+`, `embedDim 768`, `eps 0.15`, `eventSim 0.85`, `entitySim 0.88`, `gateShare ≥50%`, `gateOutlets ≥3`, `findings 57`, `revised 14`, `scoreMean 4.7`, `categoryF1 0.865`, and the taxonomy counts `recipients 19`, `roles 14` (any other count of two or more digits a scene shows is added here the same way).
- Produces: `illustrative.ts` exporting a branded type `type Illus<T> = T & { readonly __illustrative: true }` and items: `headline`, `extracted` (category Economic/Diplomacy fields, initiator China, recipient Jordan, `specific_event_name`), `clusterNames` (three near-duplicate names plus one look-alike that splits), `phases` (announced / visit / follow-up, no dates), `score` (`7.5` with a two-sentence reason), `entities` (King Abdullah II, Xi Jinping, SDIC Group, Arab Potash Company, with roles and two relationships). `<Illustrative item={…}>` is the only component that accepts `Illus<T>` and always renders the tag.

- [ ] **Step 1:** Write `facts.test.ts`: for every fact, read `../../../${fact.source}` from disk and assert the text contains `fact.value` with its leading `~`, `≥` or trailing `+` stripped; failure message is `` `${id}: "${value}" not found in ${source}` ``. Also assert every `source` file exists. Run: FAIL (no facts).
- [ ] **Step 2:** Implement `facts.ts` with the list above. Where a value does not appear verbatim in its source, open the source and correct the value to what is printed; never loosen the test. Run: PASS.
- [ ] **Step 3:** Implement `illustrative.ts` and `Illustrative.tsx`. Typecheck proves a raw string cannot be passed to `<Illustrative>`.
- [ ] **Step 4:** Commit: "Add sourced facts and tagged illustrative content".

### Task 3: Corpus, layouts and the particle field

**Files:**
- Create: `src/data/rng.ts`, `src/data/corpus.ts`, `src/field/layouts.ts`, `src/field/blend.ts`, `src/field/ParticleField.tsx`
- Test: `src/data/corpus.test.ts`, `src/field/layouts.test.ts`, `src/field/blend.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function mulberry32(seed: number): () => number;
  export type Actor = 'China' | 'Iran' | 'Russia' | 'Turkey';
  export interface Doc { i: number; salient: boolean; caseDoc: boolean; actor: Actor; selfReported: boolean;
    day: number /* 0..13 */; cluster: number; event: number; score: number /* 1..10 */; }
  export function buildCorpus(count: number): readonly Doc[];   // seed fixed at 20260829
  export type LayoutId = 'stream' | 'gate' | 'kept' | 'cardFocus' | 'cloud' | 'dayCloud' | 'clusters' | 'clustersSplit'
    | 'timeline' | 'linked' | 'scored' | 'graph' | 'actorsRaw' | 'actorsCorroborated' | 'outputs';
  export interface DocState { x: number; y: number; z: number; r: number; g: number; b: number; size: number; alpha: number; }
  export function layout(id: LayoutId, doc: Doc, corpus: readonly Doc[]): DocState;
  export function fieldAt(scenes: readonly SceneScript[], sceneIndex: number, t: number, doc: Doc, corpus: readonly Doc[]): DocState;
  export function ParticleField(props: { sceneIndex: number; t: number }): JSX.Element;
  ```
- Corpus rules: 2,000 docs in full mode, 700 in low mode (the first 700 of the same list). About 40% non-salient. Actor shares proportional to the four raw facts; `selfReported` probability per actor from the facts (Iran 0.83; others computed as `1 − corroborated/raw`). About 60 salient China docs are `caseDoc`, spread over days 3 to 9 in three bumps, sharing one `event`.
- `fieldAt`: finds the step at `t`; blends from the previous step's layout to this step's over the first `timings.move` seconds of the step with `easeInOut`. For the first step of a scene the "previous" layout is the last step's layout of the previous scene (scene 1 starts from `stream`). It never reads state left by an earlier frame.
- Non-salient docs have `alpha 0` in every layout after `gate`. `caseDoc` uses the `caseDoc` hue in every layout.

- [ ] **Step 1:** Tests. `corpus.test.ts`: two `buildCorpus(2000)` calls are deep-equal; 55–65% salient; 50–70 `caseDoc`, all China, all salient, one shared `event`; Iran self-reported share within 0.05 of `selfIran`. `layouts.test.ts`: every `LayoutId` returns finite numbers for every doc; `actorsCorroborated` gives self-reported docs `alpha ≤ 0.15`; in `clusters` every case doc on the same day lies within 1.5 units of the others. `blend.test.ts`: at a step's end `fieldAt` equals that step's `layout`; at scene n `t=0` it equals scene n−1's final layout; calling scene 9 after scene 2 gives the same result as calling scene 9 first. Run: FAIL.
- [ ] **Step 2:** Implement `rng.ts`, `corpus.ts`, `layouts.ts`, `blend.ts`. Run: PASS.
- [ ] **Step 3:** Implement `ParticleField` as one `InstancedMesh` of low-poly spheres with per-instance colour; in `useFrame` nothing is computed, the component re-derives matrices from `(sceneIndex, t)` props. Additive glow via the existing bloom in `Stage`.
- [ ] **Step 4:** Mount it in `Player`; with the placeholder scene, confirm in a browser screenshot that particles draw. Commit: "Add deterministic corpus, layouts and particle field".

### Task 4: Scenes 1 to 3 (ingest, extraction, embedding)

**Files:**
- Create: `src/scenes/s01-ingest.tsx`, `s02-extract.tsx`, `s03-embed.tsx`, `src/scene/parts.tsx`
- Modify: `src/scenes/index.ts`
- Test: `src/scenes/scenes.test.ts`

**Interfaces:**
- Consumes: `SceneScript`, `fact()`, `Illustrative`, `LayoutId`.
- Produces: `parts.tsx` exports shared forms used by later tasks: `GatePlane`, `DocCard`, `Hull({ points, hue })`, `Arc({ from, to, hue })`, `Axis({ from, to, ticks })`, `Ring({ at, value })`, `Bar({ at, height, hue })`.
- Layout per step. S1: `stream` → `gate` → `kept`. S2: `cardFocus` (three steps: one article lifts out as a card; fields appear; `specific_event_name` highlighted). S3: `cloud` (three steps: points fly to meaning-space; neighbours of the case doc light up; "nearest in meaning" link lines).
- Panel content: S1 scripts `services/pipeline/ingestion/atom_pipeline.py`, `dsr.py`, writes `documents`, fact `documents`. S2 fields written, 4 categories, 5 initiating powers, 19 recipients, fact `categoryF1`. S3 `nomic-ai/nomic-embed-text-v1.5`, facts `embedDim`, `embeddings`, pgvector HNSW; note "Positions are an illustrative layout, not real embeddings."

- [ ] **Step 1:** Write `scenes.test.ts` (applies to every registered scene, so later tasks extend coverage by registering): numbers are 1..n in order; steps sorted by `at`, first at 0, all `< duration`; every step has a non-empty caption ≤ 160 characters and a panel with a title and either rows or code; every step's `subjects` project inside the view at 16:9 and at 9:16 using `cameraAt` and `fovForAspect` (as VT's `lessons.test.ts` does); every `panel.source` exists on disk; no caption or panel string matches `/\d{2,}/` unless that string is some `fact().value`. Run: FAIL once scenes are registered without content.
- [ ] **Step 2:** Implement the three scenes and `parts.tsx`. Run tests: PASS.
- [ ] **Step 3:** Screenshot each step at 1440×900 and 390×844 with Playwright (`deviceScaleFactor: 1`), look at each, and fix overlap, clipping or anything unclear.
- [ ] **Step 4:** Commit: "Add scenes 1-3".

### Task 5: Scenes 4 to 6 (clustering, deconfliction, linking across days)

**Files:** Create `src/scenes/s04-cluster.tsx`, `s05-deconflict.tsx`, `s06-link.tsx`; modify `index.ts`.

**Interfaces:** Consumes `parts.tsx`. Layouts: S4 `dayCloud` → `clusters` (hulls draw). S5 `clusters` → `clustersSplit` (one hull divides in two; names from `illustrative.clusterNames` resolve to one canonical name). S6 `timeline` → `linked` (daily events stack along an `Axis`; `Arc`s join the case's days into one master).

Panel content: S4 `batch_cluster_events.py`, DBSCAN, facts `eps`, min_samples 1, per (country, date), writes `event_clusters`. S5 `llm_deconflict_clusters.py`, the two questions asked of the model (from the white paper, Step 4), writes `canonical_events` and `daily_event_mentions`, runs through the Batch API. S6 `consolidate_all_events.py` fact `eventSim`, `llm_deconflict_canonical_events.py`, `merge_canonical_events.py`, `master_event_id IS NULL` marks a master; fact `events`.

- [ ] **Step 1:** Register the scenes; `scenes.test.ts` fails on them. **Step 2:** Implement; tests PASS. **Step 3:** Screenshots at both sizes, reviewed and fixed. **Step 4:** Commit: "Add scenes 4-6".

### Task 6: Scenes 7 and 8 (materiality, entities)

**Files:** Create `src/scenes/s07-materiality.tsx`, `s08-entities.tsx`; modify `index.ts`.

**Interfaces:** Layouts: S7 `scored` (events rise by score; `Ring` on the case event with `illustrative.score` and its reason in the panel). S8 `graph` (entity nodes emerge from the case's documents; typed edges from `illustrative.entities`).

Panel content: S7 the five score bands with dollar thresholds as rows (text from the white paper table, added to `facts.ts` as `band1`…`band5` so the facts test covers them), fact `scoreMean`, note that the score is a model's judgment stored with its written reason. S8 5 entity types, 14 roles, 9 relationship types, fact `entitySim`, scripts `cluster_daily_entities.py`, `build_entity_cooccurrence.py`, `classify_entity_relationships.py`; fact `entities`.

- [ ] **Step 1:** Add the band facts; register scenes; tests fail. **Step 2:** Implement; PASS. **Step 3:** Screenshots reviewed. **Step 4:** Commit: "Add scenes 7-8".

### Task 7: Scenes 9 and 10 (provenance, outputs)

**Files:** Create `src/scenes/s09-provenance.tsx`, `s10-outputs.tsx`; modify `index.ts`.

**Interfaces:** Layouts: S9 `actorsRaw` (particles pile into four columns sized by the raw facts, Iran tallest) → `actorsCorroborated` (self-reported particles fade and fall away; columns re-rank) → case step (the China column's case docs glow; `jordanBefore`→`jordanAfter`, `jordanTotal` vs `saudiTotal`, `agreements`). S10 `outputs` (particles flow into four destinations: summaries, reports, dashboard, analyst assistant; a final step traces one line back from a report to its documents).

- Column labels in S9 render each actor's raw and corroborated fact values. Bars' heights are computed from the fact values parsed to numbers, not from particle counts.
- S9 must include the reports' caveat as a step caption: the self-report ratio is a real signal only where an actor's domestic outlets are in the corpus (fact `iranOutlets`; Russia and Turkey have none).
- S10 panel: summary levels daily/weekly/monthly/yearly; layered RAG; facts `findings`, `revised`; the scope note as the final step's panel note.

- [ ] **Step 1:** Add to `scenes.test.ts`: in S9 the order of `corroborated` fact values is Turkey > China > Russia > Iran and of raw values is Iran > Turkey > China > Russia (parsed from `facts`), and the final scene's last panel note equals the scope note. Register scenes; tests fail. **Step 2:** Implement; PASS. **Step 3:** Screenshots reviewed; S9 gets extra passes since it is the peak. **Step 4:** Commit: "Add scenes 9-10".

### Task 8: Landing page, fallbacks and modes

**Files:** Create `src/ui/LandingPage.tsx`, `NoWebGL.tsx`, `TextVersion.tsx`; modify `App.tsx`, `Player.tsx`, `styles.css`, `theme/effects.ts`.

**Interfaces:** `TextVersion({ scenes })` renders every scene's title, captions and panels as plain HTML. `App`: no `scene` in the address → `LandingPage`; `scene` set and WebGL available → `Player`; otherwise `TextVersion`.

- [ ] **Step 1:** Landing page: title, two-sentence description, scope note, Start button (`?scene=1`), ten scene links with their principles, a link to `docs/PIPELINE_REFRESH_RUNBOOK.md` and the reports on GitHub, and a "Read as text" link (`?text=1`).
- [ ] **Step 2:** `Player` listens for `webglcontextlost` on the canvas and switches to `TextVersion`. Low-effects mode switches on by itself after 3 seconds under 30 frames per second (VT's `frameRate.ts` logic; port its test).
- [ ] **Step 3:** Narrow layout under 720 px: panel below the caption, collapsed by default; transport full width. Keys: space, left, right.
- [ ] **Step 4:** Playwright check script (kept in the scratchpad, not the repo): load `?scene=N` for 1..10 at both sizes plus `?scene=99`, `?text=1`, `&motion=reduce`, `&low=1`; assert no console errors and that caption, panel and transport bounding boxes do not intersect and lie inside the viewport. Fix what it finds.
- [ ] **Step 5:** Commit: "Add landing page, text version and display modes".

### Task 9: Deploy and docs

**Files:** Create `.github/workflows/pages.yml`, `visualizer/README.md`; modify `README.md`, `docs/INDEX.md`, `docs/PIPELINE_REFRESH_RUNBOOK.md`, `.gitignore` (if `visualizer/node_modules` and `visualizer/dist` are not already ignored).

- [ ] **Step 1:** `pages.yml`: VT's workflow with `paths:` on push limited to `visualizer/**`, `docs/reports/**`, `docs/Soft_Power_Analytics_White_Paper.md` and the workflow file; keep `workflow_dispatch`, the one-time-setup comment, `npm ci`, `npm test`, `npm run build`, upload `visualizer/dist`.
- [ ] **Step 2:** `visualizer/README.md`: what it is, run and build commands, address options, how facts are checked, how to replace illustrative items with a real export.
- [ ] **Step 3:** One line each: main `README.md` (link to `https://mmorrisj.github.io/SoftPower_Analytics/`), `docs/INDEX.md`, and step 8 of the runbook ("update `visualizer/src/data/facts.ts` if a cited figure changed; `npm test` in `visualizer/` names any that did").
- [ ] **Step 4:** From a clean checkout state: `npm ci && npm test && npm run build`, then serve `dist/` from a subfolder path and load it to confirm the relative base works. Commit: "Add Pages deployment and docs for the walkthrough". Push.
