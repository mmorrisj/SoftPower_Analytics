import { scenes } from '../scenes';
import { usePlayer } from '../store';
import { Menu } from './Menu';

const SPEEDS = [
  { value: 1, name: 'Normal' },
  { value: 0.75, name: 'Slower' },
  { value: 0.5, name: 'Slowest' },
];

const SHORTCUTS = [
  ['Space', 'play or pause'],
  ['← →', 'step back or on'],
] as const;

function Options() {
  const low = usePlayer((s) => s.low);
  const speed = usePlayer((s) => s.speed);
  const stepByStep = usePlayer((s) => s.stepByStep);
  const { set } = usePlayer.getState();
  return (
    <div className="options">
      <label>
        <input type="checkbox" checked={stepByStep} onChange={(event) => set({ stepByStep: event.target.checked })} />
        Pause after each step
      </label>
      <label>
        <input type="checkbox" checked={low} onChange={(event) => set({ low: event.target.checked, lowChosen: true })} />
        Low effects, for slower machines
      </label>
      <label>
        Speed
        <select value={speed} onChange={(event) => set({ speed: Number(event.target.value) })}>
          {SPEEDS.map(({ value, name }) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <dl className="shortcuts">
        {SHORTCUTS.map(([key, does]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The title, a way to jump to any scene, the text version, and the options. */
export function TopBar() {
  const scene = usePlayer((s) => s.scene);
  const { goTo } = usePlayer.getState();
  const text = `?text=1#scene-${scenes[scene].number}`;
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
      <Menu className="scene-menu" name={`Choose a scene. Now on scene ${scenes[scene].number}: ${scenes[scene].title}`} label={`Scene ${scenes[scene].number} of ${scenes.length}`}>
        {(close) => (
          <ol className="scene-list">
            {scenes.map((s, index) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={index === scene ? 'true' : undefined}
                  onClick={() => {
                    goTo({ scene: index, t: 0 });
                    close();
                  }}
                >
                  <span>{s.number}</span> {s.title}
                </button>
              </li>
            ))}
          </ol>
        )}
      </Menu>
      <a className="quiet text-link" href={text}>
        Read as text
      </a>
      <Menu name="Options" label="Options">
        {() => (
          <>
            <Options />
            <a className="menu-text-link" href={text}>
              Read as text
            </a>
          </>
        )}
      </Menu>
    </header>
  );
}
