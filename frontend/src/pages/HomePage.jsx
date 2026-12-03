import React, { useEffect, useState } from 'react';
import { HOME_CONTENT } from '../data/homeContent.js';
import { AudienceIllustration, BrandLogo } from '../components/AudienceIllustrations.jsx';
import JourneyMap from '../components/JourneyMap.jsx';

export default function HomePage() {
  const [lang, setLang] = useState('ar');
  const [selectedJourney, setSelectedJourney] = useState('adults');
  const [showIntro, setShowIntro] = useState(true);

  const copy = HOME_CONTENT[lang];
  const arrow = copy.dir === 'rtl' ? '←' : '→';
  const activeJourney =
    copy.journeys.items.find((item) => item.id === selectedJourney) || copy.journeys.items[1];

  // Why: Briefly showcase the Sanad logo scaling from small to full size on first entry,
  // then unmount the overlay so it never blocks user interaction.
  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 2200);
    return () => clearTimeout(timer);
  }, []);

  // Why: Progressive scroll-reveal via IntersectionObserver so headings and cards
  // animate into view smoothly as the user scrolls down.
  useEffect(() => {
    const elements = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [lang]);

  // Why: Sync document direction (RTL for Arabic, LTR for English) whenever the user toggles language.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = copy.dir;
  }, [lang, copy.dir]);

  return (
    <div className="page-shell" dir={copy.dir}>
      {showIntro && (
        <div className="intro-splash" aria-hidden="true">
          <div className="intro-splash-logo">
            <BrandLogo size={110} />
          </div>
        </div>
      )}
      {/* Section 1 — Navigation */}
      <header className="navbar">
        <div className="container nav-inner">
          <a href="#top" className="brand">
            <BrandLogo size={46} />
          </a>

          <nav className="nav-links" aria-label="Primary">
            <a href="#top">{copy.nav.home}</a>
            <a href="#journeys">{copy.nav.explore}</a>
            <a href="#why-us">{copy.nav.about}</a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn-lang"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            >
              {copy.langLabel}
            </button>

            <a href="#journeys" className="btn btn-primary">
              <span>{copy.nav.getStarted}</span>
              <span className="cta-arrow" aria-hidden="true">{arrow}</span>
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Section 2 — Hero Section */}
        <section className="hero">
          <div className="hero-grid-bg" aria-hidden="true" />
          <div className="hero-aura" aria-hidden="true" />
          <div className="hero-orb hero-orb-1" aria-hidden="true" />
          <div className="hero-orb hero-orb-2" aria-hidden="true" />
          <svg className="hero-connectors" viewBox="0 0 1200 320" fill="none" aria-hidden="true">
            <path d="M600 90 L180 260" stroke="#B5CBE8" strokeWidth="1.5" strokeDasharray="5 7" />
            <path d="M600 90 L1020 260" stroke="#B5CBE8" strokeWidth="1.5" strokeDasharray="5 7" />
            <path d="M600 90 L140 60" stroke="#B5CBE8" strokeWidth="1.2" strokeDasharray="4 6" />
            <path d="M600 90 L1060 60" stroke="#B5CBE8" strokeWidth="1.2" strokeDasharray="4 6" />
          </svg>

          <div className="container hero-inner">
            <div className="hero-floating-top" aria-hidden="true">
              <div className="mini-chip">{copy.hero.previewTopLeft}</div>
              <div className="mini-chip">{copy.hero.previewTopRight}</div>
            </div>

            <div className="hero-emblem" aria-hidden="true">
              <BrandLogo size={76} />
            </div>

            <span className="hero-badge">{copy.hero.badge}</span>

            <h1 className="hero-title">
              {copy.hero.headlineStart}
              <br />
              <span className="hero-title-accent">{copy.hero.headlineAccent}</span>
            </h1>

            <p className="hero-subtitle">{copy.hero.subheadline}</p>

            <div className="hero-cta-row">
              <a href="#journeys" className="btn btn-primary btn-lg">
                <span>{copy.hero.primaryCta}</span>
                <span className="cta-arrow" aria-hidden="true">{arrow}</span>
              </a>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">
                {copy.hero.secondaryCta}
              </a>
            </div>

            <p className="hero-trust">{copy.hero.trustNote}</p>

            {/* Why: Interactive "Start Your Journey" direction bar lets visitors preview
                their tailored first step right on the homepage. */}
            <div className="journey-finder">
              <div className="journey-finder-head">
                <span className="finder-label">{copy.hero.journeyFinderTitle}</span>
                <div className="finder-tabs" role="tablist" aria-label={copy.journeys.title}>
                  {copy.journeys.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedJourney === item.id}
                      className={`finder-tab ${selectedJourney === item.id ? 'is-active' : ''}`}
                      onClick={() => setSelectedJourney(item.id)}
                    >
                      <span>{item.title}</span>
                      <small>{item.age}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="journey-finder-preview">
                <div className="finder-preview-info">
                  <span className="preview-tag">{activeJourney.paceLabel}</span>
                  <h3>{activeJourney.firstMission}</h3>
                  <p>{activeJourney.description}</p>
                </div>
                <a href="#journeys" className="btn btn-primary">
                  <span>{copy.hero.journeyFinderCta}</span>
                  <span className="cta-arrow" aria-hidden="true">{arrow}</span>
                </a>
              </div>
            </div>

            {/* Layered guided-learning UI preview cards */}
            <div className="hero-preview-row">
              <article className="preview-card">
                <div className="preview-card-top">
                  <span className="preview-tag">{copy.hero.previewLeftStep}</span>
                  <span className="preview-dot" />
                </div>
                <h3>{copy.hero.previewLeftTitle}</h3>
                <p>{copy.hero.previewLeftText}</p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: '68%' }} />
                </div>
              </article>

              <article className="preview-card">
                <div className="preview-card-top">
                  <span className="preview-badge-success">{copy.hero.previewRightBadge}</span>
                </div>
                <h3>{copy.hero.previewRightTitle}</h3>
                <p>{copy.hero.previewRightText}</p>
                <div className="preview-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Section 3 — Choose Your Learning Journey */}
        <section id="journeys" className="section">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.journeys.eyebrow}</span>
              <h2>{copy.journeys.title}</h2>
              <p>{copy.journeys.subtitle}</p>
            </div>

            <div className="cards-3 reveal">
              {copy.journeys.items.map((item) => (
                <article
                  key={item.id}
                  className={`journey-card ${selectedJourney === item.id ? 'is-highlighted' : ''}`}
                >
                  <AudienceIllustration type={item.id} />
                  <div className="journey-meta">{item.age}</div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <ul className="journey-list">
                    {item.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-soft btn-full"
                    onClick={() => setSelectedJourney(item.id)}
                  >
                    <span>{copy.journeys.cta}</span>
                    <span className="cta-arrow" aria-hidden="true">{arrow}</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4 — Interactive Visual Journey Map */}
        <section id="how-it-works" className="section section-tinted">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.howItWorks.eyebrow}</span>
              <h2>{copy.howItWorks.title}</h2>
              <p>{copy.howItWorks.subtitle}</p>
            </div>

            <JourneyMap howItWorks={copy.howItWorks} selectedJourney={selectedJourney} />
          </div>
        </section>

        {/* Section 5 — Featured Learning Experiences */}
        <section id="experiences" className="section">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.experiences.eyebrow}</span>
              <h2>{copy.experiences.title}</h2>
              <p>{copy.experiences.subtitle}</p>
            </div>

            <div className="experiences-grid reveal">
              {copy.experiences.items.map((exp) => (
                <article key={exp.title} className="exp-card">
                  <span className="exp-tag">{exp.tag}</span>
                  <h3>{exp.title}</h3>
                  <p>{exp.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 6 — Why This Platform? */}
        <section id="why-us" className="section section-tinted">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.whyUs.eyebrow}</span>
              <h2>{copy.whyUs.title}</h2>
              <p>{copy.whyUs.subtitle}</p>
            </div>

            <div className="why-grid reveal">
              {copy.whyUs.items.map((adv, idx) => (
                <div key={adv.title} className="why-card">
                  <span className="why-index">{idx + 1}</span>
                  <div>
                    <h3>{adv.title}</h3>
                    <p>{adv.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7 — Final CTA */}
        <section className="section">
          <div className="container">
            <div className="final-cta reveal">
              <h2>{copy.finalCta.title}</h2>
              <p>{copy.finalCta.subtitle}</p>
              <a href="#journeys" className="btn btn-light btn-lg">
                <span>{copy.finalCta.cta}</span>
                <span className="cta-arrow" aria-hidden="true">{arrow}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Section 8 — Footer */}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <div className="brand">
              <BrandLogo size={42} />
            </div>
            <p>{copy.footer.description}</p>
          </div>

          <div>
            <h4>{copy.footer.navTitle}</h4>
            <ul>
              <li><a href="#top">{copy.nav.home}</a></li>
              <li><a href="#journeys">{copy.nav.explore}</a></li>
              <li><a href="#why-us">{copy.nav.about}</a></li>
            </ul>
          </div>

          <div>
            <h4>{copy.footer.journeysTitle}</h4>
            <ul>
              {copy.journeys.items.map((j) => (
                <li key={j.id}><a href="#journeys">{j.title}</a></li>
              ))}
            </ul>
          </div>

          <div>
            <h4>{copy.footer.contactTitle}</h4>
            <ul>
              <li><a href={`mailto:${copy.footer.email}`}>{copy.footer.email}</a></li>
              <li><a href="#top">GitHub</a></li>
              <li><a href="#top">X / LinkedIn</a></li>
            </ul>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>{copy.footer.copyright}</p>
        </div>
      </footer>
    </div>
  );
}
