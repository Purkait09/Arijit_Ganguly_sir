import Image from 'next/image';
import type { PublicMedia } from '@/lib/public-data';

type Ratio = '4-5' | '4-3' | '3-2' | '1-1';

/**
 * Photograph slot. Shows the uploaded photograph (optimised, responsive) or — until one exists —
 * a plain labelled placeholder in development/staging. Never a stock or generated image.
 */
export function Photo({ media, placeholder, caption, ratio = '4-5', monogram = false, priority = false,
  sizes = '(min-width: 900px) 40vw, 100vw', todo, className = '' }: {
  media?: PublicMedia; placeholder: string; caption?: string; ratio?: Ratio; monogram?: boolean;
  priority?: boolean; sizes?: string; todo: boolean; className?: string;
}) {
  if (!media && !todo && !monogram) return null;
  return (
    <figure className={`photo ${className}`}>
      <div className={`photo-frame ratio-${ratio}`}>
        {media ? (
          <Image src={media.url} alt={media.alt} fill sizes={sizes} priority={priority} quality={70} />
        ) : (
          <div className="photo-ph" role={todo ? 'img' : undefined} aria-label={todo ? `Placeholder: ${placeholder}` : undefined} aria-hidden={todo ? undefined : true}>
            {monogram && <span className="photo-mono" aria-hidden="true">AG</span>}
            {todo && <span className="todo">{placeholder}</span>}
          </div>
        )}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
