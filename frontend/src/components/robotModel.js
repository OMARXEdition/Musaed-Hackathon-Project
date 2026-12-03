import {
  CapsuleGeometry,
  DataTexture,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  Vector3,
} from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const up = new Vector3(0, 1, 0);

function roundedPanel(shape, material, depth, bevel) {
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 10,
    steps: 1,
  });
  return new Mesh(toCreasedNormals(geometry), material);
}

function makeHead(material) {
  const outline = new Shape();
  outline.moveTo(-0.63, -0.19);
  outline.bezierCurveTo(-1.03, -0.19, -1.2, 0.1, -1.16, 0.47);
  outline.bezierCurveTo(-1.49, 0.78, -1.21, 1.28, -0.84, 1.34);
  outline.bezierCurveTo(-0.75, 1.73, -0.27, 1.97, 0.14, 1.65);
  outline.bezierCurveTo(0.43, 1.8, 0.86, 1.64, 0.91, 1.33);
  outline.bezierCurveTo(1.34, 1.18, 1.41, 0.79, 1.21, 0.33);
  outline.bezierCurveTo(1.09, -0.06, 0.89, -0.19, 0.54, -0.19);
  outline.closePath();

  const head = roundedPanel(outline, material, 0.83, 0.19);
  head.position.z = -0.48;
  return head;
}

function makeScreen(material) {
  const panel = new Shape();
  panel.moveTo(-0.56, -0.52);
  panel.lineTo(0.57, -0.52);
  panel.quadraticCurveTo(0.91, -0.52, 0.91, -0.19);
  panel.lineTo(0.91, 0.23);
  panel.quadraticCurveTo(0.91, 0.54, 0.57, 0.54);
  panel.lineTo(-0.56, 0.54);
  panel.quadraticCurveTo(-0.91, 0.54, -0.91, 0.23);
  panel.lineTo(-0.91, -0.19);
  panel.quadraticCurveTo(-0.91, -0.52, -0.56, -0.52);

  const screen = roundedPanel(panel, material, 0.09, 0.065);
  screen.position.set(0.08, 0.65, 0.51);
  return screen;
}

function makeEyes() {
  const eyes = new Group();
  const coreGeometry = new CapsuleGeometry(0.082, 0.225, 6, 12);
  const coreMaterial = new MeshBasicMaterial({ color: 0x74efff });
  const haloGeometry = new PlaneGeometry(0.43, 0.58);

  const size = 32;
  const pixels = new Uint8Array(size * size * 4).fill(255);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(2 * x / (size - 1) - 1, 2 * y / (size - 1) - 1);
      pixels[(y * size + x) * 4 + 3] = Math.round(255 * Math.max(0, 1 - distance));
    }
  }

  const haloTexture = new DataTexture(pixels, size, size);
  haloTexture.minFilter = LinearFilter;
  haloTexture.magFilter = LinearFilter;
  haloTexture.needsUpdate = true;
  const haloMaterial = new MeshBasicMaterial({
    color: 0x74efff,
    map: haloTexture,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  for (const x of [-0.405, 0.405]) {
    const core = new Mesh(coreGeometry, coreMaterial);
    core.position.x = x;
    const halo = new Mesh(haloGeometry, haloMaterial);
    halo.position.set(x, 0, -0.012);
    eyes.add(core, halo);
  }

  eyes.position.set(0.08, 0.65, 0.69);
  return eyes;
}

function terminalMarks(material) {
  const marks = new Group();
  const strokes = [
    [[-0.53, 0.23], [-0.28, 0]],
    [[-0.28, 0], [-0.53, -0.23]],
    [[0.2, -0.11], [0.53, -0.11]],
  ];

  for (const [[x1, y1], [x2, y2]] of strokes) {
    const direction = new Vector3(x2 - x1, y2 - y1, 0);
    const stroke = new Mesh(new CapsuleGeometry(0.054, direction.length(), 4, 12), material);
    stroke.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    stroke.quaternion.setFromUnitVectors(up, direction.normalize());
    marks.add(stroke);
  }
  return marks;
}

export function createRobot() {
  const robot = new Group();
  const blue = new MeshStandardMaterial({ color: 0x4b75db, roughness: 0.56 });
  const screenMaterial = new MeshStandardMaterial({ color: 0x142455, roughness: 0.54 });
  const sphere = new SphereGeometry(1, 24, 16);

  function addRoundedPart(position, scale, tilt = 0) {
    const part = new Mesh(sphere, blue);
    part.position.set(...position);
    part.scale.set(...scale);
    part.rotation.z = tilt;
    robot.add(part);
  }

  addRoundedPart([0, -0.76, 0.04], [0.65, 0.63, 0.48]);
  for (const side of [-1, 1]) {
    addRoundedPart([side * 0.64, -0.8, 0.02], [0.24, 0.45, 0.27], side * 0.42);
    addRoundedPart([side * 0.3, -1.44, 0.07], [0.25, 0.34, 0.29]);
  }

  const eyes = makeEyes();
  const chest = terminalMarks(new MeshBasicMaterial({ color: 0xf5f8fc }));
  chest.position.set(0, -0.73, 0.527);
  chest.scale.setScalar(0.5);

  robot.add(makeHead(blue), makeScreen(screenMaterial), eyes, chest);
  return { robot, eyes };
}
