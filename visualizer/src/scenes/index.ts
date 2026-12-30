import { ingest } from './s01-ingest';
import { extract } from './s02-extract';
import { embed } from './s03-embed';
import { cluster } from './s04-cluster';
import { deconflict } from './s05-deconflict';
import { link } from './s06-link';
import { materiality } from './s07-materiality';
import { entitiesScene } from './s08-entities';
import { provenance } from './s09-provenance';
import { products } from './s10-products';
import { agent } from './s11-agent';
import type { SceneScript } from './types';

/** The story, in order. */
export const scenes: readonly SceneScript[] = [ingest, extract, embed, cluster, deconflict, link, materiality, entitiesScene, provenance, products, agent];
