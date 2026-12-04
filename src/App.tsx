import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { EXPERIENCE, LINKS, PROJECTS, SKILLS } from './data';
import LidarCanvas from './LidarCanvas';
import { Chips, Ph } from './ui';

// Heavy views load only when asked for, so the first paint ships just the main page.
const Expo = lazy(() => import('./Expo'));
const ProjectDetail = lazy(() => import('./ProjectDetail'));

export default function App() {
  const [expo, setExpo] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const openProject = useCallback((i: number) => setOpen(i), []);
  const exitExpo = useCallback(() => setExpo(false), []);

  useEffect(() => { document.body.style.overflow = expo || open != null ? 'hidden' : ''; }, [expo, open]);

  const allSkills = SKILLS.flatMap(s => s.items);

  return (
    <>
      <div className={`page ${expo ? 'away' : ''}`} aria-hidden={expo}>
        <header className="topbar">
          <a href="#top" className="row gap12"><div className="logo">SK</div><span className="mono sm">shivam.khatri</span></a>
          <nav className="row gap4 mono sm">
            <a href="#work">Work</a><a href="#experience">Experience</a><a href="#contact">Contact</a>
          </nav>
        </header>

        <main id="top" className="wrapper">
          <section className="hero">
            <div className="col gap26">
              <div className="eyebrow mono"><span className="dot" />Mechatronics Eng · University of Waterloo</div>
              <h1 className="name">Shivam<br />Khatri<span className="accent">.</span></h1>
              <p className="lead">I write firmware and design hardware for robots, from field-oriented motor control on STM32 to lidar perception in ROS 2.</p>
              <div className="row wrap gap10">
                <a href="#work" className="pill dark lg">See the work ↓</a>
                <button className="pill outline lg" onClick={() => setExpo(true)}>Walk the exhibition →</button>
              </div>
            </div>
            <div className="hero-visual corners">
              <LidarCanvas />
              <div className="now-card">
                <div><span className="mono muted xs">CURRENTLY</span><b>Firmware Engineer, WATonomous</b></div>
                <div><span className="mono muted xs">GPA</span><b>3.7 / 4.0</b></div>
              </div>
            </div>
          </section>

          <section id="work" className="section">
            <div className="sec-title"><h2>Selected work</h2><span className="mono kicker">01 / 04 PROJECTS</span></div>
            <div className="cards">
              {PROJECTS.map((p, i) => (
                <button key={p.code} className="card" onClick={() => setOpen(i)}>
                  <Ph label={p.card.ph} img={p.card.img} className="card-ph" />
                  <div className="col gap10 card-text">
                    <div className="meta mono"><span className="accent-text">{p.code}</span><span>{p.date}</span><span>{p.card.meta}</span></div>
                    <h3>{p.title}</h3>
                    <p>{p.card.blurb}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section id="experience" className="section">
            <div className="sec-title"><h2>Experience</h2><span className="mono kicker">02 / LOG</span></div>
            <div className="log">
              {EXPERIENCE.map(x => (
                <div key={x.org + x.when} className="log-row">
                  <span className="mono muted sm">{x.when}</span>
                  <div><div className="b lg">{x.role}</div><div className="muted">{x.org}</div></div>
                  <span className="body">{x.what}</span>
                </div>
              ))}
            </div>
            <Chips items={allSkills} />
          </section>

          <section id="contact" className="section contact">
            <span className="mono kicker">03 / CONTACT</span>
            <h2 className="big">Let's build<br />something that moves.</h2>
            <div className="row wrap gap10 mono sm">
              <a className="pill dark" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
              <a className="pill outline" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a className="pill outline" href={LINKS.github} target="_blank" rel="noreferrer">GitHub ↗</a>
              <a className="pill outline" href={LINKS.resume} target="_blank" rel="noreferrer">Résumé PDF ↓</a>
            </div>
          </section>
        </main>
      </div>

      <Suspense fallback={null}>
        {expo && <Expo onOpen={openProject} onExit={exitExpo} paused={open != null} />}
        {open != null && <ProjectDetail index={open} onClose={() => setOpen(null)} onGo={setOpen} />}
      </Suspense>

      <button className="expo-toggle mono" onClick={() => setExpo(e => !e)}>
        <span className="ring"><span /></span>{expo ? 'Exit expo' : 'Expo mode'}
      </button>
    </>
  );
}
