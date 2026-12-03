import React, { useEffect, useState } from 'react';
import { HOME_CONTENT } from '../data/homeContent.js';
import { AudienceIllustration, BrandLogo } from '../components/AudienceIllustrations.jsx';
import './HomePage.css';
import JourneyMap from '../components/JourneyMap.jsx';

function JourneyTabIcon({ type }) {
  if (type === 'kids') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.3 7.2 17.9l.9-5.4L4.2 8.7l5.4-.8L12 3z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (type === 'seniors') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 21s-7-4.4-7-10.2C5 7.4 7.5 5 10.4 5c1.6 0 3 .8 3.6 2 .6-1.2 2-2 3.6-2C20.5 5 23 7.4 23 10.8 23 16.6 16 21 12 21z"
          transform="translate(-2 0) scale(0.92)"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M15.5 8.5l-2.2 5.2-5.2 2.2 2.2-5.2 5.2-2.2z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function HomePage() {
  const [lang, setLang] = useState('ar');
  const [selectedJourney, setSelectedJourney] = useState('adults');
  const [largeReading, setLargeReading] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  const copy = HOME_CONTENT[lang];
  const arrow = copy.dir === 'rtl' ? '←' : '→';
  const activeJourney =
    copy.journeys.items.find((item) => item.id === selectedJourney) || copy.journeys.items[1];

  // Why: Showcase the Sanad logo scaling from small to full size on entry, then unmount smoothly.
  useEffect(() => {
    const timer = setTimeout(() => setShowIntro(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  // Why: Gentle scroll-reveal that reliably reveals elements as they enter (never leaves cards stuck invisible).
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll('.reveal'));
    const revealVisible = () => {
      const vh = window.innerHeight || 800;
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 40) {
          el.classList.add('is-visible');
        }
      });
    };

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
      { threshold: 0.02, rootMargin: '60px 0px 60px 0px' }
    );

    elements.forEach((el) => observer.observe(el));
    revealVisible();
    window.addEventListener('scroll', revealVisible, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealVisible);
    };
  }, [lang]);

  // Why: Keep document direction synced (RTL Arabic / LTR English).
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = copy.dir;
  }, [lang, copy.dir]);

  return (
    <div className={`home-page page-shell ${largeReading ? 'is-large-reading' : ''}`} dir={copy.dir}>
      {showIntro && (
        <div className="intro-splash" aria-hidden="true">
          <div className="intro-splash-logo">
            <BrandLogo size={115} />
          </div>
        </div>
      )}

      <main id="top">
        {/* Section 2 — Calm, Spacious Hero */}
        <section className="hero">
          <div className="hero-grid-bg" aria-hidden="true" />
          <div className="hero-aura" aria-hidden="true" />

          <div className="container hero-inner">
            <div className="hero-emblem" aria-hidden="true">
              <BrandLogo size={82} />
            </div>

            <span className="hero-badge">{copy.hero.badge}</span>

            <h1 className="hero-title">
              {copy.hero.headlineStart}
              <br />
              <span className="hero-title-accent">{copy.hero.headlineAccent}</span>
            </h1>

            <p className="hero-subtitle">{copy.hero.subheadline}</p>

            <div className="hero-cta-row">
              <a href="#dashboard" className="btn btn-primary btn-lg">
                <span>{copy.hero.primaryCta}</span>
                <span className="cta-arrow" aria-hidden="true">{arrow}</span>
              </a>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">
                {copy.hero.secondaryCta}
              </a>
            </div>

            {/* Interactive Showcase Card — select age group to preview tailored journey */}
            <div className="hero-focus-card reveal">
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
                    <span className="finder-tab-icon">
                      <JourneyTabIcon type={item.id} />
                    </span>
                    <span className="finder-tab-text">
                      <strong>{item.title}</strong>
                      <small>{item.age}</small>
                    </span>
                  </button>
                ))}
              </div>

              <div key={activeJourney.id} className="focus-card-grid" role="tabpanel">
                <div className="focus-visual-stage">
                  <span className="focus-age-pill">{activeJourney.age}</span>
                  <div className="focus-illustration-wrap">
                    <AudienceIllustration type={activeJourney.id} />
                  </div>
                </div>

                <div className="focus-details">
                  <span className="preview-tag">{activeJourney.paceLabel}</span>
                  <h3>{activeJourney.firstMission}</h3>
                  <p>{activeJourney.description}</p>

                  <ul className="focus-highlights">
                    {activeJourney.highlights.map((point) => (
                      <li key={point}>
                        <span className="focus-check" aria-hidden="true">✓</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="focus-actions">
                    <a href="#dashboard" className="btn btn-soft">
                      <span>{copy.journeys.cta}</span>
                      <span className="cta-arrow" aria-hidden="true">{arrow}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3 — Choose Your Learning Journey (3 spacious, easy-to-read cards) */}
        <section id="journeys" className="section">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.journeys.eyebrow}</span>
              <h2>{copy.journeys.title}</h2>
              <p>{copy.journeys.subtitle}</p>
            </div>

            <div className="cards-3">
              {copy.journeys.items.map((item, idx) => (
                <article
                  key={item.id}
                  className={`journey-card reveal reveal-delay-${idx + 1} ${selectedJourney === item.id ? 'is-highlighted' : ''}`}
                >
                  <AudienceIllustration type={item.id} />
                  <div className="journey-card-top">
                    <span className="journey-meta">{item.age}</span>
                    <span className="journey-pace-pill">{item.paceLabel}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <div className="journey-info-box">
                    <div className="journey-mission-note">{item.firstMission}</div>
                    <ul className="journey-highlights-list">
                      {item.highlights.map((point) => (
                        <li key={point}>
                          <span className="focus-check" aria-hidden="true">✓</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className="btn btn-soft btn-full"
                    onClick={() => { window.location.hash = 'dashboard'; }}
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

            <div className="reveal">
              <JourneyMap howItWorks={copy.howItWorks} selectedJourney={selectedJourney} />
            </div>
          </div>
        </section>

        {/* Section 5 — Focused Outcomes & Promises (3 clean cards instead of 10) */}
        <section id="why-us" className="section">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">{copy.whyUs.eyebrow}</span>
              <h2>{copy.whyUs.title}</h2>
              <p>{copy.whyUs.subtitle}</p>
            </div>

            <div className="cards-3">
              {copy.whyUs.items.slice(0, 3).map((adv, idx) => (
                <article key={adv.title} className={`calm-card reveal reveal-delay-${idx + 1}`}>
                  <span className="why-index">{idx + 1}</span>
                  <h3>{adv.title}</h3>
                  <p>{adv.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 6 — Final CTA */}
        <section className="section">
          <div className="container">
            <div className="final-cta reveal">
              <h2>{copy.finalCta.title}</h2>
              <p>{copy.finalCta.subtitle}</p>
              <a href="#dashboard" className="btn btn-light btn-lg">
                <span>{copy.finalCta.cta}</span>
                <span className="cta-arrow" aria-hidden="true">{arrow}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="footer">
        <div className="container footer-simple reveal">
          <div className="footer-brand">
            <BrandLogo size={38} />
            <p>{copy.footer.description}</p>
          </div>
          <div className="footer-links-row">
            <a href="#top">{copy.nav.home}</a>
            <a href="#journeys">{copy.nav.explore}</a>
            <a href="#how-it-works">{copy.howItWorks.eyebrow}</a>
            <a href={`mailto:${copy.footer.email}`}>{copy.footer.email}</a>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>{copy.footer.copyright}</p>
        </div>
      </footer>
    </div>
  );
}
