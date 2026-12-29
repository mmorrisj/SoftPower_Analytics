import { say } from '../data/facts';
import { entities, relationshipExample, relationships, TAG } from '../data/illustrative';
import { ENTITY_NODES } from '../field/layouts';
import { Label, Node, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { front, PAPER } from './shared';
import type { SceneScript, Vec3 } from './types';

const LINKS_AT = 11;
const labelSpot = (node: Vec3): Vec3 => [node[0], node[1] + (node[1] > 0 ? 1.25 : -1.25), node[2]];
const midpoint = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0];

function Extras({ t }: { t: number }) {
  return (
    <>
      {entities.map((entity, index) => {
        const visible = shown(t, 2.5 + index * 0.5);
        return (
          <group key={entity.name}>
            <Node at={ENTITY_NODES[index]} radius={0.95} opacity={visible} />
            <Label at={labelSpot(ENTITY_NODES[index])} opacity={visible} tone="entity">
              {entity.name}
              <span className="label-sub">{entity.type.toLowerCase()}</span>
              <span className="label-tag">{TAG}</span>
            </Label>
          </group>
        );
      })}
      {relationships.map((link, index) => {
        const visible = shown(t, LINKS_AT + 1 + index * 0.7);
        const typed = link.type !== 'co_occurrence';
        return (
          <group key={index}>
            <Segment from={ENTITY_NODES[link.from]} to={ENTITY_NODES[link.to]} colour={palette.entity} opacity={visible * (typed ? 0.9 : 0.45)} width={typed ? 2 : 1} dashed={!typed} />
            <Label at={midpoint(ENTITY_NODES[link.from], ENTITY_NODES[link.to])} opacity={visible} tone={typed ? 'plain' : 'muted'}>
              {link.type}
              {typed && <span className="label-tag">{TAG}</span>}
            </Label>
          </group>
        );
      })}
    </>
  );
}

const camera = front(14.5, 0, -0.1);
const subjects: Vec3[] = [labelSpot(ENTITY_NODES[0]), labelSpot(ENTITY_NODES[2]), [-3.9, 0, 0], [3.9, 0, 0]];

export const entitiesScene: SceneScript = {
  id: 'entities',
  number: 8,
  title: 'Entities and relationships',
  principle: 'The same articles say who was involved. People and organisations are resolved and connected into a network.',
  duration: 32,
  Extras,
  steps: [
    {
      id: 'who',
      at: 0,
      caption: 'The same articles also say who was involved. People and organisations are extracted, then resolved so each has one identity.',
      camera,
      layout: 'graph',
      subjects,
      panel: {
        title: 'Entities',
        rows: [
          ['types', `${say('entityTypes')}: person, organisation, company, location, other`],
          ['role labels', say('roles')],
          ['resolution', `the same two stages as events: daily clustering, then linking at similarity of at least ${say('entitySim')}`],
          ['scale', `${say('entities')} resolved entities`],
        ],
        source: PAPER,
      },
    },
    {
      id: 'links',
      at: LINKS_AT,
      caption: 'Entities that appear in the same events are connected, and a model labels what kind of relationship each one is.',
      camera,
      layout: 'graph',
      subjects,
      panel: {
        title: 'Relationships',
        rows: [
          ['scripts', 'link_entities_to_events.py, build_entity_cooccurrence.py, classify_entity_relationships.py'],
          ['relationship types', say('relationTypes')],
          ['fallback', 'co_occurrence, when the evidence for a type is too thin'],
        ],
        example: relationshipExample,
        source: PAPER,
      },
    },
    {
      id: 'network',
      at: 22,
      caption: 'The result is a network an analyst can walk: from an event to its people, from a person to everything else they touched.',
      camera,
      layout: 'graph',
      subjects,
      panel: {
        title: 'What is written',
        rows: [
          ['tables', 'canonical_entities, daily_entity_mentions, entity_relationships'],
          ['in the app', 'entity profiles and network views'],
        ],
        source: PAPER,
      },
    },
  ],
};
