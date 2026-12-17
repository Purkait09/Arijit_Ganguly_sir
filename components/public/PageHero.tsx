import type { ReactNode } from 'react';
import { SectionMarker } from './SectionMarker';
import { Split } from './Split';
import { Form, type FormKind } from './Forms';

/** Opening scene for inner pages: mono label, giant title, the page's subject form, staggered intro. */
export function PageHero({ label, n, title, intro, form, children }: {
  label: string; n?: string; title: string; intro?: ReactNode; form: FormKind; children?: ReactNode;
}) {
  return (
    <section className="ph">
      <div className="ph-grid">
        <div className="ph-head">
          <SectionMarker n={n} label={label} />
          <Split as="h1" className="ph-title" text={title} />
        </div>
        <Form kind={form} className="ph-form" depth={18} />
        {intro && <div className="ph-intro"><p className="lede">{intro}</p></div>}
        {children && <div className="ph-actions">{children}</div>}
      </div>
    </section>
  );
}
