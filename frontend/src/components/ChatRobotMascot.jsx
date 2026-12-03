import React, { useEffect, useRef } from 'react';
import poster from '../assets/musaed-robot-3d.webp';

export default function ChatRobotMascot() {
  const viewport = useRef(null);

  useEffect(() => {
    const host = viewport.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let request = 0;
    let dispose;

    async function updateMotion() {
      const currentRequest = ++request;
      dispose?.();
      dispose = undefined;
      if (motion.matches) return;

      try {
        const { mountRobotScene } = await import('./robotScene.js');
        if (currentRequest === request) dispose = mountRobotScene(host);
      } catch {
        // The poster also covers devices that cannot initialize the 3D renderer.
      }
    }

    updateMotion();
    motion.addEventListener('change', updateMotion);

    return () => {
      request++;
      motion.removeEventListener('change', updateMotion);
      dispose?.();
    };
  }, []);

  return (
    <div className="hero-art">
      <div className="robot-viewport" ref={viewport} role="img" aria-label="روبوت سند الأزرق">
        <img src={poster} alt="" width="600" height="770" fetchPriority="high" />
      </div>
    </div>
  );
}
