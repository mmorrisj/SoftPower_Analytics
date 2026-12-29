import { TAG, type Example, type Illus } from '../data/illustrative';

/** The only way a made-up example reaches a panel: boxed, and tagged as what it is. */
export function Illustrative({ item }: { item: Illus<Example> }) {
  return (
    <div className="example">
      <span className="tag">{TAG}</span>
      <p className="example-title">{item.title}</p>
      <dl className="rows">
        {item.rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {item.note && <p className="example-note">{item.note}</p>}
    </div>
  );
}
