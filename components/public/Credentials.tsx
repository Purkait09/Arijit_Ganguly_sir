import { SectionMarker } from './SectionMarker';
import type { Site } from '@/lib/public-data';
import { Split } from './Split';

export function Credentials({ site, n, showPending = false, heading, showIntro = false }: { site: Site; n: string; showPending?: boolean; heading?: string; showIntro?: boolean }) {
  const { credentials: cr, todo, experience } = site;
  return (
    <section className="section band-quiet" aria-labelledby="cred-title">
      <div className="container split">
        <div className="split-head">
          <SectionMarker n={n} label="Credentials" />
          <Split as="h2" id="cred-title" text={heading ?? cr.headline} />
          {showIntro && <p className="cred-intro">{cr.intro}</p>}
          <p className="cred-years"><span className="serif">{experience.years} years</span> of teaching experience</p>
        </div>
        <ol className="timeline" data-reveal>
          {cr.items.map((c, i) => {
            const isMsc = c.title === 'M.Sc.';
            const isNiced = c.detail === 'NICED';
            const detail = isMsc && cr.mscSubject ? `Master of Science in ${cr.mscSubject}` : c.detail;
            const inst = isMsc ? cr.mscInstitution ?? c.institution : c.institution;
            return (
              <li key={i}>
                <h3>{c.title}</h3>
                <p className="detail">{detail}{inst && `, ${inst}`}</p>
                {c.note && <p className="note">{c.note}</p>}
                {isNiced && cr.nicedRole && <p className="note">{cr.nicedRole}</p>}
                {showPending && todo && isMsc && (!cr.mscSubject || !cr.mscInstitution) && (
                  <p className="pending">{!cr.mscSubject && <span className="todo">M.Sc. subject</span>}{!cr.mscInstitution && <span className="todo">M.Sc. university and year</span>}</p>
                )}
                {showPending && todo && isNiced && !cr.nicedRole && <p className="pending"><span className="todo">Research role, department and dates at NICED</span></p>}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
