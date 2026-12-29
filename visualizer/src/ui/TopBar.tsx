import { scenes } from '../scenes';
import { usePlayer } from '../store';

/** The title, a way to jump to any scene, and the effects switch. */
export function TopBar() {
  const scene = usePlayer((s) => s.scene);
  const low = usePlayer((s) => s.low);
  const { goTo, set } = usePlayer.getState();
  return (
    <header className="top">
      <a className="brand" href="./">
        Soft Power Analytics <span>how it works</span>
      </a>
      <nav className="picker" aria-label="Scenes">
        {scenes.map((s, index) => (
          <button key={s.id} type="button" className={index === scene ? 'pick now' : 'pick'} title={`${s.number}. ${s.title}`} aria-label={`Scene ${s.number}: ${s.title}`} aria-current={index === scene ? 'true' : undefined} onClick={() => goTo({ scene: index, t: 0 })}>
            {s.number}
          </button>
        ))}
      </nav>
      <button type="button" className="quiet" onClick={() => set({ low: !low })} aria-pressed={low} title="Fewer documents and no glow, for slower machines">
        Effects: {low ? 'low' : 'full'}
      </button>
    </header>
  );
}
