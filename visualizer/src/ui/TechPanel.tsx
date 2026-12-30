import { AS_OF } from '../data/facts';
import { usePlayer } from '../store';
import type { Panel } from '../scenes/types';
import { Illustrative } from './Illustrative';

/** Links go to the commit the site was built from, so they open the text its figures were checked against. */
export const REPOSITORY = `https://github.com/mmorrisj/SoftPower_Analytics/blob/${__COMMIT__ || 'main'}/`;

function SourceLink({ path, anchor }: { path: string; anchor?: string }) {
  return (
    <>
      <a href={REPOSITORY + path + (anchor ? `#${anchor}` : '')}>{path}</a>
      {AS_OF[path] && ` (${AS_OF[path]})`}
    </>
  );
}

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
          Source: <SourceLink path={panel.source} anchor={panel.anchor} />
          {panel.alsoSource && (
            <>
              {' and '}
              <SourceLink path={panel.alsoSource} anchor={panel.alsoAnchor} />
            </>
          )}
        </p>
      )}
    </>
  );
}

/** The technical layer: what runs at this step. It can be folded away. */
export function TechPanel({ panel, open, onToggle }: { panel: Panel; open: boolean; onToggle: () => void }) {
  const held = usePlayer((s) => s.held && s.playing);
  const hold = (on: boolean) => usePlayer.getState().set({ held: on });
  return (
    <section className={open ? 'tech open' : 'tech'} aria-label="Technical detail">
      <button type="button" className="tech-head" onClick={onToggle} aria-expanded={open}>
        <span className="eyebrow">{held ? 'Waiting while you read' : 'How it works'}</span>
        <span className="tech-title">{panel.title}</span>
        <span className="chevron" aria-hidden="true">
          {open ? '−' : '+'}
        </span>
      </button>
      {/* The story waits while a mouse is over the panel or focus is inside it. */}
      {open && (
        <div className="tech-body" onPointerEnter={(event) => event.pointerType === 'mouse' && hold(true)} onPointerLeave={() => hold(false)} onFocus={() => hold(true)} onBlur={() => hold(false)}>
          <PanelBody panel={panel} />
        </div>
      )}
    </section>
  );
}
