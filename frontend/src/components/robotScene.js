import {
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { createRobot } from './robotModel.js';

export function mountRobotScene(host) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!context) return;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 2.2, -2.2, 0.1, 20);
  camera.position.set(0, 0.1, 7);
  camera.lookAt(0, 0.1, 0);

  const key = new DirectionalLight(0xf7faff, 2.15);
  key.position.set(-3, 5, 6);
  const fill = new DirectionalLight(0xabc9ff, 0.65);
  fill.position.set(4, 1, 3);
  scene.add(new HemisphereLight(0xe1ebf7, 0x294b72, 1.45), key, fill);

  const { robot, eyes } = createRobot();
  scene.add(robot);
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let targetX = 0;
  let targetY = 0;
  let gazeX = 0;
  let gazeY = 0;
  let frame = 0;
  let lastFrame = null;
  let elapsed = 0;
  let inView = false;
  let disposed = false;

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;

    const halfWidth = camera.top * width / height;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }

  function trackPointer(event) {
    if (!inView) return;
    if (!finePointer.matches || event.pointerType !== 'mouse') {
      resetGaze();
      return;
    }
    const bounds = host.getBoundingClientRect();
    const centerX = bounds.left + bounds.width * 0.5;
    const centerY = bounds.top + bounds.height * 0.37;
    targetX = MathUtils.clamp((event.clientX - centerX) / (window.innerWidth * 0.26), -1, 1);
    targetY = MathUtils.clamp((centerY - event.clientY) / (window.innerHeight * 0.28), -1, 1);
  }

  function resetGaze() {
    targetX = 0;
    targetY = 0;
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    lastFrame ??= now;
    const frameTime = now - lastFrame;
    const frameInterval = 1000 / (finePointer.matches ? 60 : 30);
    if (frameTime < frameInterval - 1) return;
    lastFrame = now;

    const delta = Math.min(frameTime / 1000, 0.1);
    elapsed += delta;
    gazeX = MathUtils.damp(gazeX, targetX, 7.5, delta);
    gazeY = MathUtils.damp(gazeY, targetY, 7.5, delta);

    robot.position.y = Math.sin(elapsed * 1.45) * 0.075;
    robot.rotation.y = Math.sin(elapsed * 1.1) * 0.105;
    robot.rotation.z = Math.sin(elapsed * 0.9) * 0.027;
    eyes.position.x = 0.08 + gazeX * 0.12;
    eyes.position.y = 0.65 + gazeY * 0.09;
    renderer.render(scene, camera);
  }

  function updatePlayback() {
    if (inView && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate);
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = null;
    resetGaze();
  }

  const sizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visibilityObserver.disconnect();
    window.removeEventListener('pointermove', trackPointer);
    window.removeEventListener('pointerdown', trackPointer);
    window.removeEventListener('blur', resetGaze);
    document.documentElement.removeEventListener('pointerleave', resetGaze);
    document.removeEventListener('visibilitychange', updatePlayback);
    finePointer.removeEventListener('change', resetGaze);
    canvas.removeEventListener('webglcontextlost', dispose);
    canvas.remove();
    delete host.dataset.rendered;

    const resources = new Set();
    robot.traverse(part => {
      if (part.isMesh) {
        resources.add(part.geometry);
        resources.add(part.material);
        if (part.material.map) resources.add(part.material.map);
      }
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    if (!context.isContextLost()) renderer.forceContextLoss();
  }

  try {
    resize();
    host.append(canvas);
    host.dataset.rendered = '';
    sizeObserver.observe(host);
    visibilityObserver.observe(host);
    window.addEventListener('pointermove', trackPointer, { passive: true });
    window.addEventListener('pointerdown', trackPointer, { passive: true });
    window.addEventListener('blur', resetGaze);
    document.documentElement.addEventListener('pointerleave', resetGaze);
    document.addEventListener('visibilitychange', updatePlayback);
    finePointer.addEventListener('change', resetGaze);
    canvas.addEventListener('webglcontextlost', dispose);
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}
