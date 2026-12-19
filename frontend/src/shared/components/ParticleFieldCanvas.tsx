import { useEffect, useRef } from 'react';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  driftSpeed: number;
  driftAmp: number;
  size: number;
};

type RGB = [number, number, number];

// Predominantly crisp Google Blue like antigravity.google, with a subtle Indigo -> Violet -> Coral arc
const STOPS: { deg: number; rgb: RGB }[] = [
  { deg: 0, rgb: [37, 99, 235] },     // Crisp Google Blue
  { deg: 140, rgb: [59, 130, 246] },  // Bright Blue
  { deg: 215, rgb: [37, 99, 235] },   // Royal Blue
  { deg: 255, rgb: [99, 102, 241] },  // Subtle Indigo
  { deg: 285, rgb: [147, 51, 234] },  // Soft Violet accent
  { deg: 312, rgb: [234, 67, 53] },   // Subtle Coral-Red accent
  { deg: 332, rgb: [245, 158, 11] },  // Brief Warm Amber highlight
  { deg: 348, rgb: [79, 70, 229] },   // Back through Indigo
  { deg: 360, rgb: [37, 99, 235] },   // Crisp Google Blue
];

function sampleColor(angleRad: number): RGB {
  const deg = (((angleRad * 180) / Math.PI) % 360 + 360) % 360;
  for (let i = 0; i < STOPS.length - 1; i++) {
    const a = STOPS[i];
    const b = STOPS[i + 1];
    if (deg >= a.deg && deg <= b.deg) {
      const t = (deg - a.deg) / Math.max(1, b.deg - a.deg);
      return [
        Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t),
        Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t),
        Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t),
      ];
    }
  }
  return STOPS[0].rgb;
}

export function ParticleFieldCanvas({
  className = '',
  mode = 'hero',
  revealed = true,
}: {
  className?: string;
  mode?: 'hero' | 'ambient';
  revealed?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let particles: Particle[] = [];

    let hasPointer = false;
    let lastMoveTime = 0;
    let pointerX = 0;
    let pointerY = 0;
    let waveX = 0;
    let waveY = 0;
    let bloom = revealedRef.current ? 1 : 0;
    let revealTime = 0;

    const buildParticles = (w: number, h: number) => {
      let seed = 90210;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      // Airy organic Poisson-disc scatter matching antigravity.google density
      const area = Math.max(1, w * h);
      const count = mode === 'hero'
        ? Math.min(540, Math.max(240, Math.floor(area / 2150)))
        : Math.min(240, Math.max(110, Math.floor(area / 4200)));

      const minDist = mode === 'hero' ? 33 : 44;
      const placed: Particle[] = [];
      let attempts = 0;
      const maxAttempts = count * 12;

      while (placed.length < count && attempts < maxAttempts) {
        attempts++;
        const x = rand() * w;
        const y = rand() * h;

        let tooClose = false;
        const checkStart = Math.max(0, placed.length - 90);
        for (let j = checkStart; j < placed.length; j++) {
          const dx = placed[j].x - x;
          const dy = placed[j].y - y;
          if (dx * dx + dy * dy < minDist * minDist) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const driftAngle = rand() * Math.PI * 2;
        placed.push({
          x,
          y,
          vx: Math.cos(driftAngle) * (0.09 + rand() * 0.14),
          vy: Math.sin(driftAngle) * (0.09 + rand() * 0.14),
          phase: rand() * Math.PI * 2,
          driftSpeed: 0.35 + rand() * 0.6,
          driftAmp: 8 + rand() * 14,
          size: 0.85 + rand() * 0.35,
        });
      }
      particles = placed;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles(width, height);
      if (!hasPointer) {
        waveX = width * 0.5;
        waveY = height * 0.5;
      }
    };

    resize();

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        hasPointer = true;
        pointerX = x;
        pointerY = y;
        lastMoveTime = performance.now();
      } else {
        hasPointer = false;
      }
    };

    const onPointerLeave = () => {
      hasPointer = false;
    };

    window.addEventListener('resize', resize);
    if (!reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('mouseleave', onPointerLeave);
    }

    const draw = (now: number) => {
      const t = now * 0.001;

      if (revealedRef.current && revealTime === 0) {
        revealTime = t;
      }
      const targetBloom = revealedRef.current ? 1 : 0;
      bloom += (targetBloom - bloom) * (reducedMotion ? 1 : 0.055);

      const pointerActive = hasPointer && now - lastMoveTime < 3500;
      let targetX = width * 0.5;
      let targetY = height * 0.5;

      if (pointerActive) {
        targetX = pointerX;
        targetY = pointerY;
      } else if (!reducedMotion && revealTime > 0) {
        const elapsed = Math.max(0, t - revealTime - 1.4);
        const wanderBlend = Math.min(1, elapsed / 2.6);
        targetX =
          width * 0.5 +
          Math.sin(elapsed * 0.26) * Math.min(270, width * 0.24) * wanderBlend;
        targetY =
          height * 0.5 +
          Math.sin(elapsed * 0.41 + 0.8) * Math.min(90, height * 0.14) * wanderBlend;
      }

      waveX += (targetX - waveX) * 0.045;
      waveY += (targetY - waveY) * 0.045;

      ctx!.clearRect(0, 0, width, height);

      const scale = Math.min(1.18, Math.max(0.75, width / 1280));
      const baseRingCenter = (mode === 'hero' ? 275 : 220) * scale;
      const baseRingHalfWidth = (mode === 'hero' ? 140 : 105) * scale;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        let px = p.x;
        let py = p.y;
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;

          px = p.x + Math.sin(t * p.driftSpeed + p.phase) * p.driftAmp * 0.4;
          py = p.y + Math.cos(t * p.driftSpeed * 0.85 + p.phase) * p.driftAmp * 0.4;
        }

        const dx = px - waveX;
        const dy = py - waveY;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // Organic cloud-like hollow ring contour
        const wobble =
          Math.sin(angle * 2 + t * 0.5) * 42 * scale +
          Math.cos(angle * 3 - t * 0.35) * 26 * scale;
        const ringPeak = baseRingCenter + wobble;
        const distFromRing = Math.abs(dist - ringPeak);

        const band = Math.max(0, 1 - distFromRing / baseRingHalfWidth);
        const intensity = band * band * (3 - 2 * band) * bloom;

        if (intensity < 0.05) {
          ctx!.beginPath();
          ctx!.arc(px, py, 0.85 * p.size, 0, Math.PI * 2);
          ctx!.fillStyle = 'rgba(148, 163, 184, 0.2)';
          ctx!.fill();
          continue;
        }

        const ripple = reducedMotion ? 0 : Math.sin(t * 1.6 - dist * 0.016 + p.phase) * 4;
        const fx = px + Math.cos(angle) * (intensity * 9 + ripple * intensity);
        const fy = py + Math.sin(angle) * (intensity * 9 + ripple * intensity);

        // Slow color rotation so Google Blue dominates with gentle accent shifts
        const [r, g, b] = sampleColor(angle + t * 0.14);
        const alpha = mode === 'hero'
          ? 0.2 + intensity * 0.76
          : 0.12 + intensity * 0.34;

        // Short, clean micro-dashes (droplet/capsule feel matching antigravity.google)
        const dashLen = (1.5 + intensity * 3.1) * p.size;
        const dashWidth = (1.6 + intensity * 0.95) * p.size;
        const flowAngle =
          angle + Math.sin(angle * 2 + t * 0.45 + p.phase * 0.25) * 0.3;

        ctx!.save();
        ctx!.translate(fx, fy);
        ctx!.rotate(flowAngle);
        ctx!.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx!.lineWidth = dashWidth;
        ctx!.lineCap = 'round';
        ctx!.beginPath();
        ctx!.moveTo(-dashLen * 0.5, 0);
        ctx!.lineTo(dashLen * 0.5, 0);
        ctx!.stroke();
        ctx!.restore();
      }

      if (!reducedMotion) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    draw(0);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
