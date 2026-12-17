/**
 * A 3D subject model. The server renders the pre-rendered poster image(s) (public/models/*.webp,
 * made by scripts/render-posters.mjs from the same engine); public/models.js upgrades the figure
 * to live three.js when the device and settings allow it. Decorative: aria-hidden.
 *
 *   mode "single"  one model
 *   mode "cycle"   hero centrepiece: cycles through the models (live) or cross-fades the posters
 *   mode "swap"    follows the nearest [data-active] (the programme index)
 */
export type ModelKind = 'atom' | 'benzene' | 'dna' | 'surface' | 'chip';

export const SUBJECT: Record<ModelKind, string> = {
  atom: 'Physics', benzene: 'Chemistry', dna: 'Biology', surface: 'Mathematics', chip: 'Computer',
};

/** Which model stands for which programme. */
export const PROGRAMME_MODEL: Record<string, ModelKind> = {
  school: 'atom', 'higher-secondary': 'benzene', neet: 'dna', undergraduate: 'chip',
};

export function Model({ kinds, mode = 'single', className = '', priority = false, sizes = '(min-width: 900px) 30vw, 60vw', labels = false }: {
  kinds: ModelKind[]; mode?: 'single' | 'cycle' | 'swap'; className?: string; priority?: boolean; sizes?: string; labels?: boolean;
}) {
  return (
    <figure className={`model model--${mode} ${className}`} data-model={kinds.join(',')} data-mode={mode} aria-hidden="true">
      <span className="model-posters">
        {kinds.map((k, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- plain img: these are pre-optimised WebP posters, also used by the static export
          <img key={k} className={`model-img mi-${i}`} src={`/models/${k}.webp`} srcSet={`/models/${k}.webp 900w, /models/${k}@2x.webp 1600w`}
               sizes={sizes} width={900} height={900} alt="" decoding="async" loading={priority && i === 0 ? 'eager' : 'lazy'}
               fetchPriority={priority && i === 0 ? 'high' : 'low'} />
        ))}
      </span>
      {labels && (
        <span className="model-labels label">
          {kinds.map((k, i) => <span key={k} className={`ml-${i}`}>({SUBJECT[k]})</span>)}
        </span>
      )}
    </figure>
  );
}
