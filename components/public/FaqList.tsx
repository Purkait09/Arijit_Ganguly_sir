import Link from 'next/link';
import { SectionMarker } from './SectionMarker';

type Faq = { id: string; question: string; answer: string };

export function FaqList({ items, n, heading = 'Frequently asked questions', headingLevel = 2, showAllLink = false, bare = false, todo }: {
  items: Faq[]; n: string; heading?: string; headingLevel?: 1 | 2; showAllLink?: boolean; bare?: boolean; todo: boolean;
}) {
  const H = headingLevel === 1 ? 'h1' : 'h2';
  const list = (
    <div className="faq">
      {items.length === 0 && todo && <p className="todo">Published FAQs (add them in Admin → FAQs)</p>}
      {items.length === 0 && !todo && <p className="muted">Answers to common questions will appear here. Meanwhile, please <Link href="/contact">get in touch</Link>.</p>}
      {items.map((f, i) => (
        <details key={f.id}>
          <summary><span className="faq-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span><span className="faq-q">{f.question}</span><span className="pm" aria-hidden="true" /></summary>
          <div className="a"><p>{f.answer}</p></div>
        </details>
      ))}
    </div>
  );
  if (bare) return (
    <section className="section faq-page" aria-labelledby="faq-title">
      <div className="container"><h2 id="faq-title" className="visually-hidden">{heading}</h2>{list}</div>
    </section>
  );
  return (
    <section className="section" aria-labelledby="faq-title">
      <div className="container split">
        <div className="split-head">
          <SectionMarker n={n} label="Questions" />
          <H id="faq-title">{heading}</H>
          <p>If your question isn’t answered here, please get in touch directly.</p>
          {showAllLink && <p><Link className="link-arrow" href="/faq"><span>All questions</span></Link></p>}
        </div>
        {list}
      </div>
    </section>
  );
}
