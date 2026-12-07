import { Split } from './Split';
export function Experience({ years, headline, statement }: { years: number; headline: string; statement: string }) {
  return (
    <section className="band exp" aria-labelledby="exp-title">
      <div className="container exp-grid" data-reveal>
        <p className="exp-num" aria-hidden="true" data-count={years}><span className="exp-num-v">{years}</span></p>
        <div>
          <p className="label exp-label">{years} years of teaching experience</p>
          <Split as="h2" id="exp-title" className="exp-headline" text={headline} />
          <p className="exp-statement">{statement}</p>
        </div>
      </div>
    </section>
  );
}
