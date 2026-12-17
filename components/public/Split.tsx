import type { CSSProperties, JSX } from 'react';

type Part = { text: string; em?: boolean; className?: string };

/**
 * A heading whose letters rise into place when it scrolls into view (see public/motion.js).
 * The letters are split on the server so no script touches React-owned text. Screen readers
 * get the whole heading from aria-label; the split letters are hidden from them. Without
 * JavaScript, or with reduced motion, the heading simply shows as normal text.
 */
export function Split({ as = 'h2', text, parts, id, className }: {
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
  text?: string;
  parts?: Part[];
  id?: string;
  className?: string;
}) {
  const Tag = as as keyof JSX.IntrinsicElements;
  const list: Part[] = parts ?? [{ text: text ?? '' }];
  const label = list.map((p) => p.text).join(' ');
  let i = 0;
  const render = (s: string) =>
    s.split(/(\s+)/).map((w, wi) =>
      /^\s+$/.test(w) ? ' ' : w && (
        <span className="sw" key={wi}>
          {[...w].map((c, ci) => <span className="sc" key={ci} style={{ '--i': i++ } as CSSProperties}>{c}</span>)}
        </span>
      ));
  return (
    <Tag id={id} className={['lsplit', className].filter(Boolean).join(' ')} aria-label={label} data-split>
      <span aria-hidden="true">
        {list.map((p, pi) => (
          <span key={pi} className={p.className}>
            {pi > 0 && ' '}
            {p.em ? <em>{render(p.text)}</em> : render(p.text)}
          </span>
        ))}
      </span>
    </Tag>
  );
}
