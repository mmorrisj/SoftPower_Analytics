/**
 * Made-up detail for the case the story follows. The repository publishes
 * totals for the visit but nothing about single articles, so the examples
 * below are written to be plausible and to fit the tool's categories. They are
 * not findings. The `Illus` type means they can only be drawn by a component
 * that shows the "illustrative example" tag.
 *
 * To use real rows exported from the database, replace the values here.
 */
export type Illus<T> = T & { readonly __illustrative: true };

export interface Example {
  title: string;
  rows: readonly (readonly [string, string])[];
  note?: string;
}

const illus = <T extends object>(value: T): Illus<T> => value as Illus<T>;
const word = (text: string): Illus<{ text: string }> => illus({ text });

export const TAG = 'illustrative example';

export const headline = word('Jordan and China sign cooperation agreements as King Abdullah II begins state visit to Beijing');

export const article = illus<Example>({
  title: 'The article',
  rows: [
    ['headline', headline.text],
    ['outlet', 'a Jordanian daily'],
    ['language', 'Arabic, read as written'],
  ],
});

export const extracted = illus<Example>({
  title: 'What extraction writes for this article',
  rows: [
    ['salience', 'true'],
    ['category', 'Diplomacy; Economic'],
    ['initiating_country', 'China'],
    ['recipient_country', 'Jordan'],
    ['location', 'Beijing'],
    ['event_name', 'State visit'],
    ['specific_event_name', 'King Abdullah II state visit to Beijing'],
  ],
});

/** Names different articles gave the same visit on one day, and one event that only sounds alike. */
export const clusterNames = {
  same: [word('King Abdullah II state visit to Beijing'), word('Jordan-China summit in Beijing'), word('Xi-Abdullah talks')],
  lookAlike: word('Jordan-China trade forum in Amman'),
  canonical: word('King Abdullah II State Visit to Beijing'),
} as const;

export const clusterExample = illus<Example>({
  title: 'Names in one cluster',
  rows: [
    ['1', 'King Abdullah II state visit to Beijing'],
    ['2', 'Jordan-China summit in Beijing'],
    ['3', 'Xi-Abdullah talks'],
    ['4', 'Jordan-China trade forum in Amman'],
  ],
  note: 'The model keeps the first three together and splits off the fourth.',
});

export const phases = [word('announced'), word('the visit'), word('follow-up')] as const;

export const score = illus<Example>({
  title: 'A score and its reason',
  rows: [
    ['material_score', '7.5'],
    ['band', 'Major bilateral development'],
  ],
  note: 'Reason stored with the score: a head-of-state visit that produced signed agreements and a capital investment, not only statements.',
});

/** The same score, short enough to stand beside the event in the scene. */
export const scoreShort = word('7.5, major');

export interface ExampleEntity {
  name: string;
  type: string;
  role: string;
}

export const entities = [
  illus<ExampleEntity>({ name: 'King Abdullah II', type: 'PERSON', role: 'government_official' }),
  illus<ExampleEntity>({ name: 'Xi Jinping', type: 'PERSON', role: 'government_official' }),
  illus<ExampleEntity>({ name: 'SDIC Group', type: 'COMPANY', role: 'funding_organization' }),
  illus<ExampleEntity>({ name: 'Arab Potash Company', type: 'COMPANY', role: 'recipient_institution' }),
] as const;

/** Pairs of indexes into `entities`, with the relationship type between them. */
export const relationships = [
  illus({ from: 0, to: 1, type: 'works_with' }),
  illus({ from: 2, to: 3, type: 'partnered_with' }),
  illus({ from: 1, to: 2, type: 'co_occurrence' }),
  illus({ from: 0, to: 3, type: 'co_occurrence' }),
] as const;

export const relationshipExample = illus<Example>({
  title: 'Entities and links for this event',
  rows: [
    ['King Abdullah II', 'PERSON · government_official'],
    ['Xi Jinping', 'PERSON · government_official'],
    ['SDIC Group', 'COMPANY · funding_organization'],
    ['Arab Potash Company', 'COMPANY · recipient_institution'],
    ['Abdullah → Xi', 'works_with'],
    ['SDIC → Arab Potash', 'partnered_with'],
  ],
});

export const question = word('What did China and Jordan agree in August?');

/**
 * Two questions an analyst might put to the agent, and the data sources it
 * might call for each. `sources` are indexes into SOURCES in field/layouts.ts.
 * The first question is about the case, so the case's documents sit in its sources.
 */
export const agentAsks = [
  illus({
    text: question.text,
    sources: [2, 3, 5],
    example: illus<Example>({
      title: 'One question, and what the agent calls',
      rows: [
        ['question', question.text],
        ['initiative_ledger', 'named initiatives between the two that pass the corroboration gate'],
        ['event_timeline', 'what happened that month, in order'],
        ['document_search', 'the articles themselves, by hybrid search'],
      ],
      note: 'It does not call the provenance or entity tools: this question does not need them.',
    }),
  }),
  illus({
    text: 'Is most coverage of Iran written by Iran?',
    sources: [0, 1],
    example: illus<Example>({
      title: 'Another question, other sources',
      rows: [
        ['question', 'Is most coverage of Iran written by Iran?'],
        ['search_insight_reports', 'whether a verified report already answers it'],
        ['provenance_stats', 'the split between self-reported and third-party coverage'],
      ],
      note: 'No article search this time: the answer is a measured share, not a passage.',
    }),
  }),
] as const;
