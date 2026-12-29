export const BUILD_DURATION = 11_200;
export const BASE_YAW = -0.48;
export const BASE_PITCH = 0.58;
export const SPRITE_FONT_SIZE = 24;

const WORDS = [
  'love', 'kindness', 'beautiful', 'you', 'joy', 'wonder', 'warmth', 'smiles',
  'gentle', 'always', 'magic', 'sweet', 'bloom', 'dreams', 'caring', 'sunshine',
  'laughter', 'peace', 'hope', 'adore', 'lovely', 'happiness', 'heart', 'bright',
  'dear', 'bliss', 'tender', 'charm', 'forever', 'special', 'grace', 'precious',
];

const GREEN_WORDS = ['grow', 'hope', 'kindness', 'care', 'bloom', 'gentle', 'strong', 'life', 'peace', 'joy'];
const PETAL_PALETTES = [
  ['#8f244b', '#a62c55', '#b63261', '#98254c'],
  ['#a82b57', '#bd3768', '#ca4775', '#a72d58'],
  ['#c13d6d', '#d04a7a', '#df648c', '#b93465'],
];
const GREENS = ['#245b3e', '#2d7049', '#367e52', '#42885c', '#20583c'];

export function pseudo(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43_758.5453;
  return value - Math.floor(value);
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function screenPointToWorld(screenX, screenY, camera, depth) {
  const scale = camera.focal / (5.5 - depth);
  const x1 = (screenX - camera.centerX) / scale;
  const y2 = (camera.centerY - screenY) / scale;
  const z1 = -y2 * Math.sin(BASE_PITCH) + depth * Math.cos(BASE_PITCH);
  const y = y2 * Math.cos(BASE_PITCH) + depth * Math.sin(BASE_PITCH);
  const x = x1 * Math.cos(BASE_YAW) + z1 * Math.sin(BASE_YAW);
  const z = -x1 * Math.sin(BASE_YAW) + z1 * Math.cos(BASE_YAW);
  return { x, y, z };
}

function chooseStartingPoint(seed, width, height, camera) {
  let screenX = pseudo(seed + 103) * width;
  let screenY = pseudo(seed + 109) * height;

  // Most words begin beyond an edge, with the rest scattered across the screen.
  if (pseudo(seed + 83) < 0.58) {
    const edge = Math.floor(pseudo(seed + 127) * 4);
    if (edge === 0) {
      screenX = -18 - pseudo(seed + 131) * 60;
      screenY = pseudo(seed + 137) * height;
    } else if (edge === 1) {
      screenX = width + 18 + pseudo(seed + 139) * 60;
      screenY = pseudo(seed + 149) * height;
    } else if (edge === 2) {
      screenY = -18 - pseudo(seed + 151) * 60;
      screenX = pseudo(seed + 157) * width;
    } else {
      screenY = height + 18 + pseudo(seed + 163) * 60;
      screenX = pseudo(seed + 167) * width;
    }
  }

  const depth = -1.35 - pseudo(seed + 173) * 0.55;
  return screenPointToWorld(screenX, screenY, camera, depth);
}

function petalPoint(petal, u, v) {
  const along = Math.pow(u, 0.92);
  const widthShape = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.58);
  const theta = petal.angle + petal.twist * u + v * petal.halfAngle * widthShape;
  const radius = petal.inner + petal.length * along + 0.035 * Math.sin(Math.PI * u);
  const x = Math.cos(theta) * radius;
  const z = Math.sin(theta) * radius;
  const bowl = petal.rise * Math.sin(Math.PI * u);
  const curledEdges = petal.edgeCurl * v * v * widthShape;
  const curledTip = petal.tipCurl * Math.pow(u, 5);
  const y = petal.baseY + bowl + curledEdges + curledTip + 0.018 * Math.sin(theta * 3 + petal.angle);
  return { x, y, z };
}

function leafPoint(side, t, v, yBase, length, width, tilt) {
  const dx = side * length;
  const dy = tilt;
  const magnitude = Math.hypot(dx, dy);
  const nx = -dy / magnitude;
  const ny = dx / magnitude;
  const shape = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.82);
  const halfWidth = width * shape;
  const cx = side * (0.1 + length * t);
  const cy = yBase + tilt * t + 0.045 * Math.sin(Math.PI * t);
  const cz = side * (0.04 + 0.1 * t);
  return {
    x: cx + nx * halfWidth * v,
    y: cy + ny * halfWidth * v + 0.055 * (1 - v * v) * shape,
    z: cz + 0.055 * (1 - v * v) * shape,
  };
}

function fitCamera(particles, targetRect, width, height) {
  const targetWidth = Math.max(100, targetRect?.width || width * 0.88);
  const targetHeight = Math.max(140, targetRect?.height || height * 0.58);
  const innerWidth = targetWidth * 0.84 - 24;
  const innerHeight = targetHeight * 0.86 - 34;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const cosYaw = Math.cos(BASE_YAW);
  const sinYaw = Math.sin(BASE_YAW);
  const cosPitch = Math.cos(BASE_PITCH);
  const sinPitch = Math.sin(BASE_PITCH);

  for (const particle of particles) {
    const x1 = particle.x * cosYaw - particle.z * sinYaw;
    const z1 = particle.x * sinYaw + particle.z * cosYaw;
    const y2 = particle.y * cosPitch - z1 * sinPitch;
    const z2 = particle.y * sinPitch + z1 * cosPitch;
    const divisor = Math.max(0.5, 5.5 - z2);
    const projectedX = x1 / divisor;
    const projectedY = -y2 / divisor;
    minX = Math.min(minX, projectedX);
    maxX = Math.max(maxX, projectedX);
    minY = Math.min(minY, projectedY);
    maxY = Math.max(maxY, projectedY);
  }

  const spanX = Math.max(0.001, maxX - minX);
  const spanY = Math.max(0.001, maxY - minY);
  const focal = Math.min(innerWidth / spanX, innerHeight / spanY);
  const centerX = (targetRect ? targetRect.left + targetRect.width / 2 : width / 2)
    - focal * (minX + maxX) / 2;
  const centerY = (targetRect ? targetRect.top + targetRect.height / 2 : height * 0.565)
    - focal * (minY + maxY) / 2;

  return { focal, centerX, centerY };
}

export function createWordRose({ width, height, targetRect, makeSprite }) {
  const compact = width < 520;
  const particles = [];
  let seedCounter = 1;

  function addParticle(point, tangent, bank, palette, size, seed, group, delay, duration) {
    const word = bank[Math.floor(pseudo(seed + 5) * bank.length)];
    const color = palette[Math.floor(pseudo(seed + 19) * palette.length)];
    particles.push({
      x: point.x,
      y: point.y,
      z: point.z,
      tx: tangent.x,
      ty: tangent.y,
      tz: tangent.z,
      from: null,
      word,
      color,
      sprite: makeSprite(word, color),
      size: size * (0.84 + pseudo(seed + 7) * 0.32),
      startFontSize: (compact ? 17 : 20) + pseudo(seed + 47) * (compact ? 8 : 11),
      alpha: 0.82 + pseudo(seed + 29) * 0.18,
      group,
      delay,
      duration,
      seed,
    });
  }

  function addPetalLayer(config) {
    const across = compact ? 5 : 6;
    const along = compact ? 13 : 16;
    for (let petalIndex = 0; petalIndex < config.count; petalIndex += 1) {
      const angle = (Math.PI * 2 * petalIndex) / config.count + config.offset;
      const petal = {
        ...config,
        angle,
        twist: config.twist * (petalIndex % 2 ? 1 : -1),
      };
      for (let alongIndex = 0; alongIndex < along; alongIndex += 1) {
        for (let acrossIndex = 0; acrossIndex < across; acrossIndex += 1) {
          const seed = seedCounter++;
          const u = 0.035 + 0.93 * (alongIndex + 0.5 + (pseudo(seed) - 0.5) * 0.24) / along;
          const v = -0.94 + 1.88 * (acrossIndex + 0.5 + (pseudo(seed + 2) - 0.5) * 0.2) / across;
          const point = petalPoint(petal, u, v);
          const next = petalPoint(petal, Math.min(0.995, u + 0.012), v);
          const delay = config.delay + (1 - u) * 780 + pseudo(seed + 41) * 520;
          addParticle(
            point,
            { x: next.x - point.x, y: next.y - point.y, z: next.z - point.z },
            WORDS,
            config.palette,
            config.size,
            seed,
            'petal',
            delay,
            1_850 + pseudo(seed + 43) * 650,
          );
        }
      }
    }
  }

  // Outer, middle and inner layers overlap to form a mostly closed rosebud.
  addPetalLayer({
    count: 8, inner: 0.055, length: 0.7, halfAngle: 0.48,
    baseY: 1.16, rise: 0.24, edgeCurl: 0.24, tipCurl: 0.34,
    twist: 0.21, offset: 0.1, size: compact ? 7.3 : 7.8,
    palette: PETAL_PALETTES[0], delay: 3_350,
  });
  addPetalLayer({
    count: 7, inner: 0.035, length: 0.52, halfAngle: 0.52,
    baseY: 1.3, rise: 0.23, edgeCurl: 0.22, tipCurl: 0.4,
    twist: 0.27, offset: 0.38, size: compact ? 7.2 : 7.6,
    palette: PETAL_PALETTES[1], delay: 4_950,
  });
  addPetalLayer({
    count: 5, inner: 0.018, length: 0.34, halfAngle: 0.55,
    baseY: 1.42, rise: 0.2, edgeCurl: 0.19, tipCurl: 0.44,
    twist: 0.31, offset: 0.18, size: compact ? 7 : 7.4,
    palette: PETAL_PALETTES[2], delay: 6_450,
  });

  // A small spiral of words creates the folded heart of the bud.
  const centreCount = compact ? 140 : 190;
  for (let index = 0; index < centreCount; index += 1) {
    const seed = seedCounter++;
    const t = index / (centreCount - 1);
    const angle = t * Math.PI * 8.5;
    const radius = 0.012 + 0.155 * t;
    const point = {
      x: Math.cos(angle) * radius,
      y: 1.52 + 0.075 * Math.sin(angle * 1.5) + 0.025 * t,
      z: Math.sin(angle) * radius,
    };
    const next = {
      x: Math.cos(angle + 0.025) * (radius + 0.001),
      y: point.y,
      z: Math.sin(angle + 0.025) * (radius + 0.001),
    };
    addParticle(
      point,
      { x: next.x - point.x, y: 0, z: next.z - point.z },
      WORDS,
      PETAL_PALETTES[2],
      7,
      seed,
      'centre',
      7_900 + pseudo(seed) * 850,
      1_500,
    );
  }

  // Pointed sepals tuck underneath the petals.
  for (let index = 0; index < 5; index += 1) {
    const angle = (Math.PI * 2 * index) / 5 + 0.2;
    const length = compact ? 8 : 10;
    const across = compact ? 3 : 4;
    for (let alongIndex = 0; alongIndex < length; alongIndex += 1) {
      for (let acrossIndex = 0; acrossIndex < across; acrossIndex += 1) {
        const seed = seedCounter++;
        const t = (alongIndex + 0.5) / length;
        const v = -1 + (2 * (acrossIndex + 0.5)) / across;
        const radius = 0.1 + 0.37 * t;
        const widthAtRow = 0.085 * Math.sin(Math.PI * t);
        const theta = angle + v * widthAtRow;
        const point = {
          x: Math.cos(theta) * radius,
          y: 1.1 - 0.17 * t + 0.025 * v * v,
          z: Math.sin(theta) * radius,
        };
        addParticle(
          point,
          { x: -Math.sin(theta), y: -0.15, z: Math.cos(theta) },
          GREEN_WORDS,
          GREENS,
          6.1,
          seed,
          'sepal',
          2_900 + pseudo(seed) * 550,
          1_450,
        );
      }
    }
  }

  // A gently curved stem, assembled from green words from the bottom upward.
  const stemRows = compact ? 58 : 86;
  const stemAround = compact ? 4 : 5;
  for (let row = 0; row < stemRows; row += 1) {
    const t = (row + 0.35) / stemRows;
    const centreY = 1.05 - 3.1 * t;
    const centreX = 0.09 * Math.sin(t * 2.45) - 0.015;
    const centreZ = 0.035 * Math.sin(t * 3.1);
    for (let around = 0; around < stemAround; around += 1) {
      const seed = seedCounter++;
      const angle = Math.PI * 2 * (around / stemAround + (row % 2) * 0.08);
      const radius = 0.045;
      const point = {
        x: centreX + Math.cos(angle) * radius,
        y: centreY,
        z: centreZ + Math.sin(angle) * radius,
      };
      const tangent = {
        x: (-0.09 * 2.45 * Math.cos(t * 2.45)) / stemRows - Math.sin(angle) * 0.04,
        y: -3.1 / stemRows,
        z: (0.035 * 3.1 * Math.cos(t * 3.1)) / stemRows + Math.cos(angle) * 0.04,
      };
      addParticle(
        point, tangent, GREEN_WORDS, GREENS, 6.3, seed, 'stem',
        180 + (1 - t) * 1_850 + pseudo(seed) * 320, 1_650,
      );
    }
  }

  // Two pointed leaves attach at different points along the stem.
  const leafRows = compact ? 18 : 25;
  const leafAcross = compact ? 5 : 6;
  const leaves = [
    { side: -1, y: -0.6, length: 0.94, width: 0.22, tilt: 0.5 },
    { side: 1, y: -1.02, length: 0.88, width: 0.205, tilt: -0.4 },
  ];
  leaves.forEach((leaf, leafIndex) => {
    for (let row = 0; row < leafRows; row += 1) {
      for (let across = 0; across < leafAcross; across += 1) {
        const seed = seedCounter++;
        const t = 0.025 + 0.95 * (row + 0.5) / leafRows;
        const v = -1 + (2 * (across + 0.5)) / leafAcross;
        const point = leafPoint(leaf.side, t, v, leaf.y, leaf.length, leaf.width, leaf.tilt);
        const next = leafPoint(leaf.side, Math.min(0.99, t + 0.012), v, leaf.y, leaf.length, leaf.width, leaf.tilt);
        addParticle(
          point,
          { x: next.x - point.x, y: next.y - point.y, z: next.z - point.z },
          GREEN_WORDS,
          GREENS,
          6,
          seed,
          'leaf',
          1_900 + leafIndex * 430 + pseudo(seed) * 550,
          1_750,
        );
      }
    }
  });

  const camera = fitCamera(particles, targetRect, width, height);
  for (const particle of particles) {
    particle.from = chooseStartingPoint(particle.seed, width, height, camera);
  }

  return { particles, camera };
}
