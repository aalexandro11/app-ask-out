import { useEffect, useRef } from 'react';
import {
  BASE_PITCH,
  BASE_YAW,
  BUILD_DURATION,
  clamp,
  createWordRose,
  SPRITE_FONT_SIZE,
} from '../rose/roseGeometry.js';

function createSpriteCache() {
  const cache = new Map();

  function makeSprite(word, color) {
    const key = `${word}|${color}`;
    if (cache.has(key)) return cache.get(key);

    const sprite = document.createElement('canvas');
    const spriteContext = sprite.getContext('2d');
    if (!spriteContext) return null;

    spriteContext.font = `700 ${SPRITE_FONT_SIZE}px Georgia, 'Times New Roman', serif`;
    sprite.width = Math.ceil(spriteContext.measureText(word).width + 8);
    sprite.height = 32;

    const context = sprite.getContext('2d');
    context.font = `700 ${SPRITE_FONT_SIZE}px Georgia, 'Times New Roman', serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    context.fillText(word, sprite.width / 2, sprite.height / 2 + 1);
    cache.set(key, sprite);
    return sprite;
  }

  return makeSprite;
}

function project(point, yaw, pitch, focal, centerX, centerY) {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const rotatedX = point.x * cosYaw - point.z * sinYaw;
  const rotatedZ = point.x * sinYaw + point.z * cosYaw;
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const rotatedY = point.y * cosPitch - rotatedZ * sinPitch;
  const depth = point.y * sinPitch + rotatedZ * cosPitch;
  const scale = focal / (5.5 - depth);

  return {
    x: centerX + rotatedX * scale,
    y: centerY - rotatedY * scale,
    depth,
    scale,
  };
}

export default function RoseCanvas({ active }) {
  const canvasRef = useRef(null);
  const targetRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;

    const canvas = canvasRef.current;
    const target = targetRef.current;
    const context = canvas?.getContext('2d', { alpha: true });
    if (!canvas || !target || !context) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const makeSprite = createSpriteCache();
    let particles = [];
    let camera = { focal: 1, centerX: window.innerWidth / 2, centerY: window.innerHeight * 0.565 };
    let animationFrame = 0;
    let startTime = 0;
    let lastDrawTime = 0;
    let elapsedBeforePause = 0;
    let disposed = false;

    function draw(elapsed) {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      if (!width || !height || !particles.length) return;

      context.clearRect(0, 0, width, height);
      const turnTime = Math.max(0, elapsed - BUILD_DURATION);
      const yaw = BASE_YAW + (prefersReducedMotion ? 0 : turnTime * 0.000035);
      const pitch = BASE_PITCH + (prefersReducedMotion ? 0 : 0.018 * Math.sin(turnTime * 0.00012));
      const drawList = [];

      for (const particle of particles) {
        const raw = prefersReducedMotion
          ? 1
          : clamp((elapsed - particle.delay) / particle.duration, 0, 1);
        if (raw <= 0) continue;

        const eased = 1 - Math.pow(1 - raw, 3);
        const swirl = (1 - eased) * 0.12 * Math.sin((1 - eased) * Math.PI * 2 + particle.seed);
        const current = {
          x: particle.from.x + (particle.x - particle.from.x) * eased + swirl,
          y: particle.from.y + (particle.y - particle.from.y) * eased + swirl * 0.55,
          z: particle.from.z + (particle.z - particle.from.z) * eased,
        };
        const screenPoint = project(current, yaw, pitch, camera.focal, camera.centerX, camera.centerY);
        const nextPoint = project({
          x: current.x + particle.tx * 0.045,
          y: current.y + particle.ty * 0.045,
          z: current.z + particle.tz * 0.045,
        }, yaw, pitch, camera.focal, camera.centerX, camera.centerY);

        let angle = Math.atan2(nextPoint.y - screenPoint.y, nextPoint.x - screenPoint.x);
        if (angle > Math.PI / 2 || angle < -Math.PI / 2) angle += Math.PI;
        drawList.push({
          particle,
          point: screenPoint,
          angle,
          eased,
          opacity: particle.alpha * Math.min(1, raw * 1.5),
        });
      }

      // Draw back-to-front so overlapping word-petals keep their 3D depth.
      drawList.sort((left, right) => left.point.depth - right.point.depth);
      for (const item of drawList) {
        const { particle, point, angle, eased, opacity } = item;
        if (!particle.sprite) continue;

        const finalFontSize = clamp(particle.size * (point.scale / 105), 4, 9.2);
        const fontSize = particle.startFontSize * (1 - eased) + finalFontSize * eased;
        const spriteScale = fontSize / SPRITE_FONT_SIZE;
        const spriteWidth = particle.sprite.width * spriteScale;
        const spriteHeight = particle.sprite.height * spriteScale;

        context.save();
        context.translate(point.x, point.y);
        context.rotate(angle);
        context.globalAlpha = opacity * clamp(0.82 + point.depth * 0.045, 0.55, 1);
        context.drawImage(
          particle.sprite,
          -spriteWidth / 2,
          -spriteHeight / 2,
          spriteWidth,
          spriteHeight,
        );
        context.restore();
      }

      // A few restrained glimmers add atmosphere without obscuring the rose.
      const glimmers = [
        [0.13, 0.22, 1.4], [0.86, 0.24, 1.2], [0.12, 0.72, 1.1],
        [0.89, 0.76, 1.4], [0.25, 0.12, 1], [0.77, 0.13, 1.1],
      ];
      glimmers.forEach(([x, y, radius], index) => {
        const pulse = 0.48 + 0.32 * Math.sin(elapsed * 0.001 + index * 1.6);
        context.beginPath();
        context.arc(width * x, height * y, radius * pulse, 0, Math.PI * 2);
        context.fillStyle = 'rgba(204, 117, 148, 0.32)';
        context.fill();
      });
    }

    function buildScene() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 520 ? 1.15 : 1.35);
      canvas.width = Math.round(rect.width * pixelRatio);
      canvas.height = Math.round(rect.height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const targetRect = target.getBoundingClientRect();
      const scene = createWordRose({
        width: rect.width,
        height: rect.height,
        targetRect,
        makeSprite,
      });
      particles = scene.particles;
      camera = scene.camera;
      draw(prefersReducedMotion ? BUILD_DURATION + 1 : elapsedBeforePause);
      return true;
    }

    function animate(timestamp) {
      if (disposed) return;
      if (!startTime) startTime = timestamp - elapsedBeforePause;
      const elapsed = timestamp - startTime;
      elapsedBeforePause = elapsed;
      const targetInterval = window.innerWidth < 520 ? 58 : 42;

      if (timestamp - lastDrawTime >= targetInterval) {
        draw(elapsed);
        lastDrawTime = timestamp;
      }
      animationFrame = window.requestAnimationFrame(animate);
    }

    function handleResize() {
      if (!buildScene()) return;
      lastDrawTime = 0;
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        return;
      }

      if (!prefersReducedMotion && !animationFrame) {
        startTime = 0;
        animationFrame = window.requestAnimationFrame(animate);
      }
    }

    buildScene();
    if (!prefersReducedMotion) {
      animationFrame = window.requestAnimationFrame(animate);
    }

    let resizeTimeout = 0;
    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          window.clearTimeout(resizeTimeout);
          resizeTimeout = window.setTimeout(handleResize, 120);
        })
      : null;
    resizeObserver?.observe(target);
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disposed = true;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      window.clearTimeout(resizeTimeout);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [active]);

  return (
    <>
      <div className="rose-target" ref={targetRef} aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="rose-canvas"
        role="img"
        aria-label="A closed 3D rose formed entirely from words that fly in from across the screen."
      >
        A rose made from words like love, kindness, joy and beautiful.
      </canvas>
    </>
  );
}
