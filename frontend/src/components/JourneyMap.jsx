import React, { useState } from 'react';

// Why: Visual stepping-stone map makes the learning flow intuitive for kids (big tactile nodes)
// and seniors (clear sequence + large readable detail card) across all screen sizes.
export default function JourneyMap({ howItWorks, selectedJourney }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const steps = howItWorks.steps || [];
  const activeStep = steps[activeIndex] || steps[0];
  const ageNote = howItWorks.ageMapNote?.[selectedJourney] || '';

  return (
    <div className="journey-map-wrap">
      {ageNote && <div className="map-age-pill">{ageNote}</div>}

      <div className="map-track" role="tablist" aria-label={howItWorks.title}>
        <div className="map-road-line" aria-hidden="true">
          <div
            className="map-road-progress"
            style={{ width: `${(activeIndex / Math.max(1, steps.length - 1)) * 100}%` }}
          />
        </div>

        {steps.map((step, idx) => {
          const isActive = idx === activeIndex;
          const isPassed = idx < activeIndex;
          return (
            <button
              key={step.num}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`map-node ${isActive ? 'is-active' : ''} ${isPassed ? 'is-passed' : ''}`}
              onClick={() => setActiveIndex(idx)}
            >
              <span className="map-node-circle">{isPassed ? '✓' : step.num}</span>
              <span className="map-node-label">{step.title}</span>
            </button>
          );
        })}
      </div>

      {activeStep && (
        <div key={activeIndex} className="map-detail-card" role="tabpanel">
          <div className="map-detail-head">
            <span className="preview-tag">{activeStep.badge}</span>
            <span className="map-step-counter">
              {activeStep.num} / {steps.length}
            </span>
          </div>
          <h3>{activeStep.title}</h3>
          <p>{activeStep.description}</p>
          <div className="map-detail-footer">
            {activeStep.example && <div className="map-example-chip">{activeStep.example}</div>}
            <div className="map-step-nav">
              <button
                type="button"
                className="btn-step-nav"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
              >
                ‹
              </button>
              <button
                type="button"
                className="btn-step-nav"
                disabled={activeIndex === steps.length - 1}
                onClick={() => setActiveIndex((prev) => Math.min(steps.length - 1, prev + 1))}
              >
                ›
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
