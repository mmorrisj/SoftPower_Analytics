import { say, SCOPE_NOTE } from '../data/facts';
import { scenes } from '../scenes';
import { REPOSITORY } from './TechPanel';

/** The front page: what this is, where to start, and every scene by name. It is plain HTML, so it works everywhere. */
export function LandingPage() {
  return (
    <main className="page landing">
      <p className="eyebrow">Soft Power Analytics</p>
      <h1>How a pile of news becomes a measured picture of influence</h1>
      <p className="lede">
        An animated walkthrough of the pipeline, following one real event (a state visit to Beijing in {say('caseMonth')}) from raw articles to a published finding. Each step shows what it means for the analysis, and beside it what
        actually runs.
      </p>
      <p className="actions">
        <a className="button" href="?scene=1">
          Start the walkthrough
        </a>
        <a className="link" href="?text=1">
          Read it as text
        </a>
      </p>
      <ol className="cards">
        {scenes.map((scene) => (
          <li key={scene.id}>
            <a href={`?scene=${scene.number}`}>
              <span className="card-number">{scene.number}</span>
              <span className="card-title">{scene.title}</span>
              <span className="card-text">{scene.principle}</span>
            </a>
          </li>
        ))}
      </ol>
      <section className="about">
        <h2>About the numbers</h2>
        <p>
          Figures shown as findings are copied from this repository&rsquo;s <a href={`${REPOSITORY}docs/reports/README.md`}>reports</a> and <a href={`${REPOSITORY}docs/Soft_Power_Analytics_White_Paper.md`}>white paper</a>, and each
          panel names its source. The dots are a fixed, made-up sample shaped like the real corpus. Single articles, names and scores shown for the case are examples, and are tagged &ldquo;illustrative example&rdquo; wherever they
          appear.
        </p>
        <p>
          To run a refresh, follow the <a href={`${REPOSITORY}docs/PIPELINE_REFRESH_RUNBOOK.md`}>pipeline refresh runbook</a>, which has the full stage order.
        </p>
        <p className="scope">{SCOPE_NOTE}</p>
        <p className="keys">In the walkthrough: space plays and pauses, and the left and right arrow keys move between steps.</p>
      </section>
    </main>
  );
}
