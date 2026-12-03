import React, { useEffect, useRef } from 'react';
import robotArtwork from '../assets/sanad-robot.png';
import leftLegArtwork from '../assets/sanad-robot-leg-left.png';
import rightLegArtwork from '../assets/sanad-robot-leg-right.png';
import './RobotMascot.css';

const ROBOT_WIDTH = 72;
const ROBOT_HEIGHT = 96;
const EDGE_GAP = 16;
const SPEED = 90;

/** Supplied Sanad artwork, with its black backdrop removed in the PNG asset. */
export default function RobotMascot({ passwordFocused = false, celebrating = false }) {
  const anchorRef = useRef(null);

  useEffect(() => {
    const anchor = anchorRef.current;
    const card = document.querySelector('.login-card');
    if (!anchor || !card) return undefined;

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let x = EDGE_GAP;
    let y = EDGE_GAP;
    let target = null;
    let previous = 0;
    let frame = 0;
    let pauseUntil = 0;
    let direction = 1;
    let layout = {};
    let pointer = { x: -1000, y: -1000 };
    let pointerOnRobot = false;
    let surpriseTimer = 0;

    const updateLayout = () => {
      layout = {
        maxX: Math.max(EDGE_GAP, innerWidth - ROBOT_WIDTH - EDGE_GAP),
        maxY: Math.max(EDGE_GAP, innerHeight - ROBOT_HEIGHT - EDGE_GAP),
        card: card.getBoundingClientRect(),
      };
    };
    const place = () => { anchor.style.transform = `translate3d(${x}px, ${y}px, 0)`; };
    const updatePointerInteraction = () => {
      if (reduceMotion.matches) return;
      const bounds = anchor.getBoundingClientRect();
      const cardBounds = card.getBoundingClientRect();
      const insideMascot = pointer.x >= bounds.left && pointer.x <= bounds.right
        && pointer.y >= bounds.top && pointer.y <= bounds.bottom;
      const coveredByCard = pointer.x >= cardBounds.left && pointer.x <= cardBounds.right
        && pointer.y >= cardBounds.top && pointer.y <= cardBounds.bottom;
      const overRobot = insideMascot && !coveredByCard;
      if (overRobot && !pointerOnRobot) {
        anchor.classList.remove('is-surprised');
        void anchor.offsetWidth;
        anchor.classList.add('is-surprised');
        window.clearTimeout(surpriseTimer);
        surpriseTimer = window.setTimeout(() => anchor.classList.remove('is-surprised'), 560);
      }
      pointerOnRobot = overRobot;
    };
    const chooseDestination = (now) => {
      updateLayout();
      direction *= -1;
      const peekAtCard = Math.random() < 0.34;
      const crossBehindCard = peekAtCard || Math.random() < 0.68;
      const cardCenter = layout.card.top + layout.card.height / 2 - ROBOT_HEIGHT / 2;
      const cardEdgeY = Math.random() < 0.5
        ? layout.card.top - ROBOT_HEIGHT * 0.45
        : layout.card.bottom - ROBOT_HEIGHT * 0.55;
      const targetY = Math.max(EDGE_GAP, Math.min(layout.maxY,
        crossBehindCard ? cardCenter : cardEdgeY + (Math.random() - 0.5) * 90));
      const cardEdgeX = direction > 0
        ? layout.card.left - ROBOT_WIDTH * 0.62
        : layout.card.right - ROBOT_WIDTH * 0.38;
      target = {
        x: peekAtCard
          ? Math.max(EDGE_GAP, Math.min(layout.maxX, cardEdgeX))
          : direction > 0 ? layout.maxX : EDGE_GAP,
        y: targetY,
      };
      anchor.classList.toggle('is-peeking', peekAtCard);
      anchor.classList.add('is-walking');
      anchor.classList.remove('is-resting');
      pauseUntil = now;
    };
    const tick = (now) => {
      if (!previous) previous = now;
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      if (!target && now >= pauseUntil) chooseDestination(now);
      if (target) {
        const dx = target.x - x;
        const dy = target.y - y;
        const distance = Math.hypot(dx, dy);
        const step = SPEED * dt;
        if (distance <= step) {
          x = target.x;
          y = target.y;
          target = null;
          const rest = 550 + Math.random() * 900;
          pauseUntil = now + rest;
          anchor.classList.remove('is-walking');
          anchor.classList.add('is-resting');
          if (anchor.classList.contains('is-peeking')) {
            anchor.classList.add('peek-paused');
            window.setTimeout(() => anchor.classList.remove('peek-paused'), rest);
          }
        } else {
          x += dx / distance * step;
          y += dy / distance * step;
        }
        place();
      }
      updatePointerInteraction();
      frame = requestAnimationFrame(tick);
    };
    const onPointerMove = (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (reduceMotion.matches) return;
      const bounds = anchor.getBoundingClientRect();
      const centerX = bounds.left + bounds.width * 0.425;
      const centerY = bounds.top + bounds.height * 0.414;
      const nx = Math.max(-1.5, Math.min(1.5, (event.clientX - centerX) / 85));
      const ny = Math.max(-1.2, Math.min(1.2, (event.clientY - centerY) / 90));
      anchor.style.setProperty('--eye-x', `${nx}px`);
      anchor.style.setProperty('--eye-y', `${ny}px`);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(surpriseTimer);
      updateLayout();
      anchor.style.display = innerWidth <= 760 || innerHeight < 300 ? 'none' : '';
      if (anchor.style.display === 'none') return;
      if (!reduceMotion.matches) {
        if (x > layout.maxX || y > layout.maxY) { x = EDGE_GAP; y = Math.min(layout.maxY, innerHeight * 0.2); direction = 1; }
        place();
        previous = 0;
        frame = requestAnimationFrame(tick);
      } else {
        anchor.classList.remove('is-walking');
        anchor.classList.add('is-resting');
        place();
      }
    };
    const observer = new ResizeObserver(() => { updateLayout(); });
    observer.observe(card);
    addEventListener('resize', start);
    addEventListener('pointermove', onPointerMove, { passive: true });
    reduceMotion.addEventListener('change', start);
    start();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener('resize', start);
      removeEventListener('pointermove', onPointerMove);
      window.clearTimeout(surpriseTimer);
      reduceMotion.removeEventListener('change', start);
    };
  }, []);

  return (
    <div ref={anchorRef} className={`mascot-anchor is-resting${passwordFocused ? ' covers-eyes' : ''}${celebrating ? ' is-celebrating' : ''}`} aria-hidden="true">
      <div className="mascot-parts">
        <img className="robot-leg robot-leg-left" src={leftLegArtwork} alt="" draggable="false" />
        <img className="robot-leg robot-leg-right" src={rightLegArtwork} alt="" draggable="false" />
        <img className="mascot-art" src={robotArtwork} alt="" draggable="false" />
        <span className="robot-eye-mask robot-eye-mask-left"><i className="robot-eye" /></span>
        <span className="robot-eye-mask robot-eye-mask-right"><i className="robot-eye" /></span>
      </div>
    </div>
  );
}
