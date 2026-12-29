import type { Panel } from '../scenes/types';
import { Illustrative } from './Illustrative';

export const REPOSITORY = 'https://github.com/mmorrisj/SoftPower_Analytics/blob/main/';

/** The contents of a step's technical panel. Used by the player and by the text version. */
export function PanelBody({ panel }: { panel: Panel }) {
  return (
    <>
      {panel.rows && (
        <dl className="rows">
          {panel.rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {panel.code && <pre className="code">{panel.code}</pre>}
      {panel.example && <Illustrative item={panel.example} />}
      {panel.note && <p className="note">{panel.note}</p>}
      {panel.source && (
        <p className="source">
          Source: <a href={REPOSITORY + panel.source}>{panel.source}</a>
          {panel.alsoSource && (
            <>
              {' and '}
              <a href={REPOSITORY + panel.alsoSource}>{panel.alsoSource}</a>
            </>
          )}
        </p>
      )}
    </>
  );
}

/** The technical layer: what runs at this step. It can be folded away. */
export function TechPanel({ panel, open, onToggle }: { panel: Panel; open: boolean; onToggle: () => void }) {
  return (
    <aside className={open ? 'tech open' : 'tech'} aria-label="Technical detail">
      <button type="button" className="tech-head" onClick={onToggle} aria-expanded={open}>
        <span className="eyebrow">How it works</span>
        <span className="tech-title">{panel.title}</span>
        <span className="chevron" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      {open && (
        <div className="tech-body">
          <PanelBody panel={panel} />
        </div>
      )}
    </aside>
  );
}
