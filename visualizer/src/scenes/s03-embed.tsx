import { say } from '../data/facts';
import { question } from '../data/illustrative';
import { ExampleLabel, Label, Ring, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { caseEvent, front, PAPER, view } from './shared';
import type { SceneScript, Vec3 } from './types';

const c = caseEvent.centre;
const ASK: Vec3 = [c[0] - 2.6, c[1] + 2.1, c[2] + 0.5];
const NEAREST: Vec3[] = [
  [c[0] - 0.5, c[1] + 0.3, c[2]],
  [c[0] + 0.2, c[1] + 0.5, c[2]],
  [c[0] - 0.1, c[1] - 0.2, c[2]],
];

function Extras({ t }: { t: number }) {
  const found = shown(t, 12);
  const asked = shown(t, 22);
  return (
    <>
      <Label at={[0, 4.6, 0]} opacity={shown(t, 2.5, 10)} tone="muted">
        near each other = similar in meaning
      </Label>
      <Ring at={c} radius={1.35} colour={palette.caseDoc} opacity={found * 0.8} dashed />
      <Label at={[c[0] + 0.2, c[1] - 1.75, c[2]]} opacity={found} tone="case">
        articles about the visit
      </Label>
      <ExampleLabel at={ASK} opacity={asked} tone="strong" item={question} prefix="question: " keepInView />
      {NEAREST.map((to, index) => (
        <Segment key={index} from={ASK} to={to} colour={palette.edge} opacity={shown(t, 23 + index * 0.4) * 0.8} dashed />
      ))}
    </>
  );
}

export const embed: SceneScript = {
  id: 'embed',
  number: 3,
  title: 'Embedding',
  principle: 'Each article becomes a point in a space of meaning, where articles that say similar things sit together.',
  duration: 31,
  Extras,
  steps: [
    {
      id: 'cloud',
      at: 0,
      caption: 'Each article is turned into a list of numbers that captures its meaning. Articles that say similar things land near each other.',
      camera: front(20),
      layout: 'cloud',
      subjects: [
        [-6.8, 0, 0],
        [6.8, 0, 0],
      ],
      panel: {
        title: 'Embedding',
        rows: [
          ['model', 'nomic-ai/nomic-embed-text-v1.5'],
          ['dimensions', say('embedDim')],
          ['script', 'services/pipeline/embeddings/embed_missing_documents.py'],
          ['stored in', 'PostgreSQL with pgvector, HNSW index'],
          ['vectors', say('embeddings')],
        ],
        note: 'Positions here are an illustrative layout, not real embeddings. This picture has three dimensions; the real space has many more.',
        source: PAPER,
        anchor: 'technology-stack',
      },
    },
    {
      id: 'together',
      at: 10,
      caption: 'The articles about the visit sit together, whatever outlet or wording they came from. Nobody told the system they were related.',
      camera: view([c[0] + 2.4, c[1] + 1.4, c[2] + 10], [c[0], c[1], c[2]]),
      layout: 'cloud',
      subjects: [
        [c[0] - 1.4, c[1], c[2]],
        [c[0] + 1.4, c[1], c[2]],
      ],
      panel: {
        title: 'Similarity',
        rows: [
          ['measure', 'cosine similarity between two vectors'],
          ['used for', 'grouping articles into events, linking events across days, and search'],
        ],
        source: PAPER,
        anchor: 'technology-stack',
      },
    },
    {
      id: 'search',
      at: 21,
      caption: 'The same space is what the analyst assistant searches later. A question is embedded too, and the nearest material comes back.',
      camera: view([c[0] - 3.2, c[1] + 2.2, c[2] + 11.5], [c[0] - 0.7, c[1] + 0.7, c[2]]),
      layout: 'cloud',
      subjects: [ASK, [c[0] + 1.2, c[1] - 0.6, c[2]]],
      panel: {
        title: 'Retrieval',
        rows: [
          ['search', 'vector similarity plus lexical hybrid search'],
          ['then', 'cross-encoder reranking'],
          ['picked up in', 'the last scene, where the assistant answers a question'],
        ],
        source: PAPER,
        anchor: 'layered-rag-context-architecture',
      },
    },
  ],
};
