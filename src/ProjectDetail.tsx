import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LINKS, PROJECTS, pad2 } from './data';
import { Chips, Ph } from './ui';

export default function ProjectDetail({ index, onClose, onGo }: { index: number; onClose: () => void; onGo: (i: number) => void }) {
  const p = PROJECTS[index];
  const n = PROJECTS.length;
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => { requestAnimationFrame(() => setShown(true)); ref.current?.focus(); }, []);
  useEffect(() => { ref.current?.scrollTo(0, 0); }, [index]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') onGo((index + 1) % n);
      if (e.key === 'ArrowLeft') onGo((index + n - 1) % n);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  const close = () => { setShown(false); setTimeout(onClose, 380); };

  return (
    <div ref={ref} tabIndex={-1} className={`detail ${shown ? 'shown' : ''}`} role="dialog" aria-modal="true" aria-label={p.title}>
      <div className="detail-bar mono">
        <button className="pill light sm" onClick={close}>← Back</button>
        <span className="muted nowrap">{p.code} / P—0{n}</span>
        <div className="row gap6">
          <button className="round-btn" aria-label="Previous project" onClick={() => onGo((index + n - 1) % n)}>←</button>
          <button className="round-btn" aria-label="Next project" onClick={() => onGo((index + 1) % n)}>→</button>
        </div>
      </div>

      <article className="detail-body">
        <header className="col gap22">
          <div className="meta mono"><span className="accent-text">{p.code}</span><span>{p.org}</span><span>{p.date}</span><span>{p.role}</span></div>
          <h1 className="detail-title">{p.title}</h1>
          <p className="lead wide">{p.tagline}</p>
          <div className="corners"><Ph label={p.hero} img={p.heroImg} className="hero-ph" /></div>
        </header>

        <div className="metrics">
          {p.metrics.map(m => (
            <div key={m.l}><i /><b>{m.v}</b><span className="mono muted sm">{m.l}</span></div>
          ))}
        </div>

        <Section n="01" title="OVERVIEW">
          <div className="overview">
            <div className="col gap26">
              {(['problem', 'approach', 'result'] as const).map(k => (
                <div key={k} className="col gap8"><span className="mono muted sm">{k.toUpperCase()}</span><p className="prose">{p[k]}</p></div>
              ))}
            </div>
            <div className="spec">
              <div className="spec-head mono">SPEC SHEET</div>
              {p.specs.map(s => <div key={s.k} className="spec-row"><span className="mono muted sm">{s.k}</span><b>{s.v}</b></div>)}
            </div>
          </div>
        </Section>

        <Section n="02" title="SYSTEM ARCHITECTURE">
          <div className="arch">
            {p.arch.map((a, i) => (
              <div key={a.t} className="arch-step">
                <div className="arch-node"><span className="mono accent-text xs">{pad2(i)}</span><b>{a.t}</b><span className="mono muted xs">{a.s}</span></div>
                {i < p.arch.length - 1 && <span className="arrow" aria-hidden="true">→</span>}
              </div>
            ))}
          </div>
        </Section>

        <Section n="03" title="ENGINEERING HIGHLIGHTS">
          <div className="col">
            {p.highlights.map((h, i) => <div key={i} className="hl"><span className="mono accent-text">{pad2(i)}</span><p>{h}</p></div>)}
          </div>
        </Section>

        <Section n="04" title="BUILD GALLERY">
          <div className="gallery">
            {p.gallery.map((g, i) => (
              <figure key={g.c}><Ph label={g.ph} img={g.img} /><figcaption className="mono muted sm">FIG. {pad2(i)} — {g.c}</figcaption></figure>
            ))}
          </div>
        </Section>

        <Section n="05" title="STACK & LINKS">
          <div className="row-between wrap gap20">
            <Chips items={p.stack} />
            <a className="pill dark mono sm" href={LINKS.github} target="_blank" rel="noreferrer">Source on GitHub ↗</a>
          </div>
        </Section>

        <button className="next-proj" onClick={() => onGo((index + 1) % n)}>
          <span className="mono muted sm">NEXT PROJECT →</span>
          <span className="next-title">{PROJECTS[(index + 1) % n].title}</span>
        </button>
      </article>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="col gap28">
      <div className="sec-head mono"><span className="accent-text">{n}</span><span>{title}</span><i /></div>
      {children}
    </section>
  );
}
