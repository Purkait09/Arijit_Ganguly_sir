export function Experience({ years, headline, statement }: { years: number; headline: string; statement: string }) {
  return (
    <section className="band exp" aria-labelledby="exp-title">
      <div className="container exp-grid" data-reveal>
        <p className="exp-num" aria-hidden="true">{years}</p>
        <div>
          <p className="label exp-label">{years} years of teaching experience</p>
          <h2 id="exp-title" className="exp-headline">{headline}</h2>
          <p className="exp-statement">{statement}</p>
        </div>
      </div>
    </section>
  );
}
