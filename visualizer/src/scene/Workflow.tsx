import { nextOf, type Flow } from '../data/products';
import { SOURCE_RADIUS, SUPPLY_NODES } from '../field/layouts';
import type { Vec3 } from '../scenes/types';
import { palette } from '../theme';
import { easeInOut, progressAt } from '../timeline/easing';
import { isNarrow } from '../ui/narrow';
import { Marker, ProductCard, Segment, shown, StageBox } from './parts';

/** Seconds after a step begins before its marker sets off, and the time it takes over the whole route. */
const SET_OFF = 2.6;
const TRAVEL = 6.4;

/** A phone held upright has height to spare and no width, so there the workflow is stretched upwards. */
export const stretch = (y: number): number => (y + 0.7) * 1.9 - 1;
const PHONE_PRODUCT_Y = 7.6;
export const PHONE_KEY_Y = 10.6;

/** The boxes in a long row take turns to sit higher and lower, or they would not fit side by side. A phone needs it for short rows too. */
const placeOf = (line: Flow, index: number, narrow: boolean): Vec3 => {
  const [x, row, z] = line.stages[index].at;
  const longRow = ['summaries', 'publications', 'rebuild'].includes(line.id) || (line.id === 'report' && index >= 6);
  const y = longRow || (narrow && (index < 2 || line.id === 'batch')) ? row + (index % 2 ? -0.7 : 0.7) : row;
  // A new batch has the longest rows, so on a phone they also close up, to leave room for the page.
  return [narrow && line.id === 'batch' ? -7 + (x + 7) * 0.86 : x, narrow ? stretch(y) : y, z];
};
const productAt = ({ product }: Flow, narrow: boolean): Vec3 => (narrow ? [product.at[0], PHONE_PRODUCT_Y, 0] : product.at);

/** One product line's workflow, with a marker travelling through it: the visit, or a new batch. */
export function Workflow({ line, t, from, to }: { line: Flow; t: number; from: number; to: number }) {
  const narrow = isNarrow();
  const opacity = shown(t, from + 0.6, to);
  if (opacity <= 0.01) return null;
  const spots = line.stages.map((_, index) => placeOf(line, index, narrow));
  const end = productAt(line, narrow);
  const stops = [...line.route.map((stage) => spots[stage]), end];
  const along = progressAt(t, from + SET_OFF, TRAVEL) * (stops.length - 1);
  const leg = Math.min(Math.floor(along), stops.length - 2);
  const p = easeInOut(along - leg);
  const at: Vec3 = [stops[leg][0] + (stops[leg + 1][0] - stops[leg][0]) * p, stops[leg][1] + (stops[leg + 1][1] - stops[leg][1]) * p, 0];
  // A stage off the marker's route lights with the stage that hands on to it.
  const reached = (stage: number): number => {
    const onRoute = line.route.indexOf(stage);
    if (onRoute >= 0) return onRoute;
    const before = line.stages.findIndex((_, index) => nextOf(line, index).includes(stage));
    return before >= 0 ? reached(before) + 1 : 0;
  };
  const done = along >= stops.length - 1.4;
  return (
    <>
      {line.sources.map((source) =>
        line.feeds.map((stage) => <Segment key={`${source}-${stage}`} from={[SUPPLY_NODES[source][0], SUPPLY_NODES[source][1] + SOURCE_RADIUS, 0]} to={spots[stage]} colour={palette.document} opacity={opacity * 0.35} dashed />),
      )}
      {line.stages.map((_, index) => nextOf(line, index).map((next) => <Segment key={`${index}-${next}`} from={spots[index]} to={spots[next]} opacity={opacity * (along >= reached(index) ? 0.9 : 0.3)} width={1.5} />))}
      <Segment from={spots[line.route[line.route.length - 1]]} to={end} opacity={opacity * (done ? 0.9 : 0.3)} width={1.5} />
      <Marker at={at} opacity={opacity} />
      {line.stages.map((stage, index) => (
        <StageBox key={stage.name} at={spots[index]} name={stage.name} model={stage.model} lit={along + 0.05 >= reached(index) && t >= from + SET_OFF ? 1 : 0} opacity={opacity} />
      ))}
      <ProductCard at={end} title={line.product.title} where={line.product.where} opacity={opacity * (done ? 1 : 0.35)} />
    </>
  );
}
