import { getSite } from '@/lib/public-data';
import { pageMetadata } from '@/lib/seo/meta';
import { Crumbs } from '@/components/public/Crumbs';
import { Photo } from '@/components/public/Photo';
import { SectionMarker } from '@/components/public/SectionMarker';
import { Credentials } from '@/components/public/Credentials';
import { EnquiryCTA } from '@/components/public/EnquiryCTA';
import { T, Todo } from '@/components/public/T';
import { Split } from '@/components/public/Split';

export const revalidate = 3600;
export const generateMetadata = () => pageMetadata('about', '/about');

export default async function About() {
  const site = await getSite();
  const { about, todo, photos, experience, credentials } = site;
  const showCareer = about.career.length > 0 || todo;
  return (
    <>
      <Crumbs items={[{ name: 'About', path: '/about' }]} />
      <section className="about-intro" id="person">
        <div className="container about-grid">
          <Photo media={photos.portrait} placeholder="Portrait of Arijit Ganguly" caption="Arijit Ganguly" monogram priority todo={todo} sizes="(min-width: 1200px) 420px, (min-width: 900px) 36vw, 90vw" />
          <div>
            <SectionMarker n="01" label="About" />
            <Split as="h1" text="Meet Arijit Ganguly" />
            <p className="about-role">Teacher · {experience.years} years of experience</p>
            <p className="lede">{about.introduction}</p>
            {(about.subjectsTaught || todo) && <p className="sub"><T v={about.subjectsTaught} label="Subjects he teaches, in one sentence" todo={todo} /></p>}
            {(about.biography || todo) && <div className="bio prose"><p><T v={about.biography} label="Short biography in his own words" todo={todo} /></p></div>}
          </div>
        </div>
      </section>

      <Credentials site={site} n="02" showPending />

      <section className="section">
        <div className="container split">
          <div className="split-head">
            <SectionMarker n="03" label="Research" />
            <h2>Research experience at NICED</h2>
          </div>
          <div className="prose" data-reveal>
            <p className="lede">
              Alongside his teaching background, Arijit Ganguly has worked as a Research Assistant at NICED, the National
              Institute of Cholera and Enteric Diseases in Kolkata — a research institute of the Indian Council of Medical Research.
            </p>
            {credentials.nicedRole ? <p>{credentials.nicedRole}</p> : todo && <p><Todo show label="Role, area of research and dates at NICED" /></p>}
          </div>
        </div>
      </section>

      {/* Shown only once there is a career timeline to show (or as a reminder in development). */}
      {showCareer && (
        <section className="section">
          <div className="container split">
            <div className="split-head">
              <SectionMarker n="04" label="Teaching" />
              <h2>{experience.years} years of teaching</h2>
            </div>
            <div data-reveal>
              {about.career.length > 0 ? (
                <ol className="career">{about.career.map((c, i) => <li key={i}><span className="label">{c.years}</span><p>{c.text}</p></li>)}</ol>
              ) : (
                <p><Todo show={todo} label="Teaching career timeline: schools, institutions, years" /></p>
              )}
            </div>
          </div>
        </section>
      )}

      {(about.philosophy || todo || photos.explaining) && (
        <section className="section band-quiet">
          <div className="container split">
            <div className="split-head">
              <SectionMarker n={showCareer ? '05' : '04'} label="Philosophy" />
              <h2>On learning</h2>
            </div>
            <div data-reveal>
              {(about.philosophy || todo) && <blockquote className="philosophy"><T v={about.philosophy} label="A short paragraph on learning and examinations, in his own words" todo={todo} /></blockquote>}
              <Photo media={photos.explaining} ratio="3-2" placeholder="Photograph of Arijit Ganguly explaining a concept" todo={todo} sizes="(min-width: 900px) 55vw, 100vw" />
            </div>
          </div>
        </section>
      )}
      <EnquiryCTA site={site} />
    </>
  );
}
