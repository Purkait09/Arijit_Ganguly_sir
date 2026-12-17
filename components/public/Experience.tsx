import { Split } from './Split';
import { Photo } from './Photo';
import type { PublicMedia } from '@/lib/public-data';

/** "24" scene: the count-up number, the real portrait and the experience statement. */
export function Experience({ years, headline, statement, portrait }: { years: number; headline: string; statement: string; portrait?: PublicMedia }) {
  return (
    <section className="exp" aria-labelledby="exp-title">
      <div className="exp-grid">
        <div className="exp-numcol">
          <p className="exp-num" aria-hidden="true" data-count={years}><span className="exp-num-v">{years}</span></p>
          <p className="label exp-label">Years of teaching experience</p>
        </div>
        <div className="exp-photo" data-reveal>
          <Photo media={portrait} placeholder="Portrait of Arijit Ganguly" ratio="4-5" todo={false}
                 sizes="(min-width: 900px) 26vw, 70vw" />
          <p className="label exp-cap">Arijit Ganguly · M.Sc., B.Ed.</p>
        </div>
        <div className="exp-copy">
          <Split as="h2" id="exp-title" className="exp-headline" text={headline} />
          <p className="exp-statement">{statement}</p>
        </div>
      </div>
    </section>
  );
}
