import { SectionMarker } from './SectionMarker';

/** Renders only when real, consented, approved testimonials exist. */
export function Testimonials({ items, n }: { items: { id: string; quote: string; attribution: string; context: string; year: number | null }[]; n: string }) {
  if (items.length === 0) return null;
  return (
    <section className="section" aria-labelledby="t-title">
      <div className="container">
        <SectionMarker n={n} label="From students and parents" />
        <h2 id="t-title" className="visually-hidden">Testimonials</h2>
        <div className="quotes">
          {items.map((t) => (
            <figure key={t.id} data-reveal>
              <blockquote><p>“{t.quote}”</p></blockquote>
              <figcaption><strong>{t.attribution}</strong>{t.context && <span> · {t.context}</span>}{t.year && <span> · {t.year}</span>}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
