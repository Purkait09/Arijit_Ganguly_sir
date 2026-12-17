import type { ReactNode } from 'react';
import { SectionMarker } from './SectionMarker';
import { Split } from './Split';
import { Model, type ModelKind } from './Model';

/** Opening scene for inner pages: mono label, giant title, the page's 3D subject model, staggered intro. */
export function PageHero({ label, n, title, intro, model, children }: {
  label: string; n?: string; title: string; intro?: ReactNode; model: ModelKind; children?: ReactNode;
}) {
  return (
    <section className="ph">
      <div className="ph-grid">
        <div className="ph-head">
          <SectionMarker n={n} label={label} />
          <Split as="h1" className="ph-title" text={title} />
        </div>
        <Model kinds={[model]} className="ph-model" priority sizes="(min-width: 900px) 22vw, 40vw" />
        {intro && <div className="ph-intro"><p className="lede">{intro}</p></div>}
        {children && <div className="ph-actions">{children}</div>}
      </div>
    </section>
  );
}
