import { watch } from './s01-watch';
import { ingest } from './s02-ingest';
import { extract } from './s03-extract';
import { embed } from './s04-embed';
import { cluster } from './s05-cluster';
import { deconflict } from './s06-deconflict';
import { link } from './s07-link';
import { materiality } from './s08-materiality';
import { entitiesScene } from './s09-entities';
import { provenance } from './s10-provenance';
import { products } from './s11-products';
import { agent } from './s12-agent';
import { refresh } from './s13-refresh';
import { checks } from './s14-checks';
import type { SceneScript } from './types';

/** The story, in order. */
export const scenes: readonly SceneScript[] = [watch, ingest, extract, embed, cluster, deconflict, link, materiality, entitiesScene, provenance, products, agent, refresh, checks];
