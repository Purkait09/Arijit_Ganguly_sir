import { SectionMarker } from './SectionMarker';
import { Photo } from './Photo';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';

export function Approach({ site, n, detailed = false, showPhoto = true }: { site: Site; n: string; detailed?: boolean; showPhoto?: boolean }) {
  const { approach, todo, photos } = site;
  return (
    <section className="section" aria-labelledby="approach-title">
      <div className="container split">
        <div className="split-head">
          <SectionMarker n={n} label="Teaching approach" />
          <Split as="h2" id="approach-title" text={approach.headline} />
          <p>{approach.intro}</p>
          {!approach.confirmedBySir && todo && <p><span className="todo">Draft wording, to be confirmed by Arijit Ganguly</span></p>}
          {showPhoto && <Photo media={photos.notes} ratio="4-3" placeholder="Photograph of handwritten notes or teaching material" sizes="24rem" todo={todo} />}
        </div>
        <ol className="steps" data-reveal>
          {approach.steps.map((s, i) => (
            <li key={s.title}>
              <span className="n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {detailed && <p className="detail">{s.detail}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
