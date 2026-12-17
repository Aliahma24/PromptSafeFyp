import { useEffect, useRef } from 'react';

function useReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Card 1 Canvas: Glowing amber honeycomb ripple + breathing isolation cells */
function HexPulseCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const reduced = useReducedMotion();
    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent ? parent.clientWidth : 340;
      h = parent ? parent.clientHeight : 340;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawHex = (cx: number, cy: number, r: number) => {
      ctx!.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx!.moveTo(x, y);
        else ctx!.lineTo(x, y);
      }
      ctx!.closePath();
    };

    const render = (now: number) => {
      const t = now * 0.001;
      ctx!.clearRect(0, 0, w, h);

      const radius = 19;
      const dx = radius * Math.sqrt(3);
      const dy = radius * 1.5;

      // Moving golden scan pulse origin across the honeycomb
      const pulseX = w * 0.4 + Math.cos(t * 0.55) * (w * 0.24);
      const pulseY = h * 0.34 + Math.sin(t * 0.7) * (h * 0.16);
      const ringR = ((t * 58) % 240) + 10;

      for (let row = -1; row * dy < h + radius; row++) {
        for (let col = -1; col * dx < w + radius; col++) {
          const cx = col * dx + (row % 2 === 0 ? 0 : dx * 0.5);
          const cy = row * dy;

          // Fade cleanly toward bottom text area and outer right edge
          const distCenter = Math.hypot(cx - w * 0.42, cy - h * 0.32);
          const baseFade = Math.max(0, 1 - distCenter / (Math.max(w, h) * 0.65));
          if (baseFade <= 0.03) continue;

          const dPulse = Math.hypot(cx - pulseX, cy - pulseY);
          const wave = reduced ? 0.25 : Math.exp(-Math.pow((dPulse - ringR) / 38, 2));
          const shimmer = reduced ? 0 : (Math.sin(t * 1.8 + col * 0.7 + row * 0.9) + 1) * 0.14;
          const glow = Math.min(1, baseFade * (0.3 + wave * 0.85 + shimmer));

          drawHex(cx, cy, radius - 1.5);
          if (wave > 0.12) {
            ctx!.fillStyle = `rgba(234, 179, 8, ${(wave * baseFade * 0.18).toFixed(3)})`;
            ctx!.fill();
          }
          ctx!.strokeStyle = `rgba(234, 179, 8, ${(glow * 0.52).toFixed(3)})`;
          ctx!.lineWidth = 1 + wave * 0.6;
          ctx!.stroke();

          ctx!.beginPath();
          ctx!.arc(cx, cy, 1.4 + wave * 1.1, 0, Math.PI * 2);
          ctx!.fillStyle = `rgba(250, 204, 21, ${(glow * 0.68).toFixed(3)})`;
          ctx!.fill();
        }
      }

      if (!reduced) raf = window.requestAnimationFrame(render);
    };

    render(0);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full" />;
}

/** Card 2 Canvas: Autonomous gliding cursor arrows + gentle trails (Antigravity middle card) */
function FloatingAgentsCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const reduced = useReducedMotion();
    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent ? parent.clientWidth : 340;
      h = parent ? parent.clientHeight : 340;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const agents = [
      { cx: 0.48, cy: 0.4, rx: 0.24, ry: 0.16, sx: 0.55, sy: 0.85, phase: 0.3, color: '#E9D5FF', size: 1.05 },
      { cx: 0.64, cy: 0.46, rx: 0.2, ry: 0.18, sx: -0.62, sy: 0.48, phase: 1.7, color: '#C4B5FD', size: 0.95 },
      { cx: 0.34, cy: 0.52, rx: 0.22, ry: 0.14, sx: 0.48, sy: -0.72, phase: 3.1, color: '#A78BFA', size: 0.85 },
      { cx: 0.56, cy: 0.24, rx: 0.24, ry: 0.12, sx: 0.7, sy: 0.52, phase: 4.5, color: '#F472B6', size: 0.85 },
      { cx: 0.28, cy: 0.36, rx: 0.16, ry: 0.16, sx: -0.5, sy: -0.6, phase: 2.4, color: '#818CF8', size: 0.82 },
      { cx: 0.74, cy: 0.56, rx: 0.16, ry: 0.14, sx: 0.58, sy: -0.52, phase: 5.2, color: '#F0ABFC', size: 0.8 },
    ];

    const posAt = (a: (typeof agents)[number], t: number) => ({
      x: (a.cx + Math.cos(t * a.sx + a.phase) * a.rx) * w,
      y: (a.cy + Math.sin(t * a.sy + a.phase * 1.3) * a.ry) * h,
    });

    const render = (now: number) => {
      const t = reduced ? 1.2 : now * 0.001;
      ctx!.clearRect(0, 0, w, h);

      // Soft pulsing constellation watermark on top-right
      const pulse = 0.08 + (Math.sin(t * 1.4) + 1) * 0.04;
      const constX = w * 0.72;
      const constY = h * 0.38;
      ctx!.fillStyle = `rgba(167, 139, 250, ${pulse.toFixed(3)})`;
      for (const [ox, oy] of [
        [0, -20],
        [20, 0],
        [-20, 0],
        [0, 20],
      ]) {
        ctx!.beginPath();
        ctx!.arc(constX + ox, constY + oy, 9, 0, Math.PI * 2);
        ctx!.fill();
      }

      // Draw each gliding agent cursor with subtle motion trail
      for (const a of agents) {
        const cur = posAt(a, t);
        const prev = posAt(a, t - 0.04);
        const angle = Math.atan2(cur.y - prev.y, cur.x - prev.x);

        // Subtle fading trail behind arrow
        ctx!.beginPath();
        for (let step = 0; step <= 8; step++) {
          const p = posAt(a, t - step * 0.06);
          if (step === 0) ctx!.moveTo(p.x, p.y);
          else ctx!.lineTo(p.x, p.y);
        }
        const tail = posAt(a, t - 0.48);
        const grad = ctx!.createLinearGradient(cur.x, cur.y, tail.x, tail.y);
        grad.addColorStop(0, `${a.color}66`);
        grad.addColorStop(1, `${a.color}00`);
        ctx!.strokeStyle = grad;
        ctx!.lineWidth = 1.6 * a.size;
        ctx!.lineCap = 'round';
        ctx!.stroke();

        // Crisp paper-plane / cursor pointer oriented along flight direction
        ctx!.save();
        ctx!.translate(cur.x, cur.y);
        ctx!.rotate(angle);
        ctx!.scale(a.size, a.size);
        ctx!.beginPath();
        ctx!.moveTo(9, 0);
        ctx!.lineTo(-6, -5.2);
        ctx!.lineTo(-3, 0);
        ctx!.lineTo(-6, 5.2);
        ctx!.closePath();
        ctx!.fillStyle = a.color;
        ctx!.shadowColor = a.color;
        ctx!.shadowBlur = 8;
        ctx!.fill();
        ctx!.restore();
      }

      if (!reduced) raf = window.requestAnimationFrame(render);
    };

    render(0);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full" />;
}

/** Card 3 Canvas: Animated audit trace beams traveling across coordinate grid */
function AuditTracesCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const reduced = useReducedMotion();
    let raf = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = parent ? parent.clientWidth : 340;
      h = parent ? parent.clientHeight : 340;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const grid = 32;

    const beams = [
      { axis: 'v' as const, lane: 5, speed: 62, len: 115, offset: 0, color: '#F43F5E' },
      { axis: 'v' as const, lane: 7, speed: 48, len: 95, offset: 140, color: '#FACC15' },
      { axis: 'v' as const, lane: 9, speed: 56, len: 85, offset: 250, color: '#FB7185' },
      { axis: 'h' as const, lane: 5, speed: 52, len: 120, offset: 60, color: '#38BDF8' },
      { axis: 'h' as const, lane: 6, speed: -44, len: 105, offset: 190, color: '#818CF8' },
      { axis: 'h' as const, lane: 3, speed: 38, len: 90, offset: 280, color: '#60A5FA' },
    ];

    const render = (now: number) => {
      const t = reduced ? 1.5 : now * 0.001;
      ctx!.clearRect(0, 0, w, h);

      // Subtle coordinate grid + intersection nodes
      ctx!.strokeStyle = 'rgba(96, 165, 250, 0.11)';
      ctx!.lineWidth = 1;
      for (let x = 0; x <= w; x += grid) {
        ctx!.beginPath();
        ctx!.moveTo(x, 0);
        ctx!.lineTo(x, h);
        ctx!.stroke();
      }
      for (let y = 0; y <= h; y += grid) {
        ctx!.beginPath();
        ctx!.moveTo(0, y);
        ctx!.lineTo(w, y);
        ctx!.stroke();
      }
      ctx!.fillStyle = 'rgba(147, 197, 253, 0.22)';
      for (let x = 0; x <= w; x += grid) {
        for (let y = 0; y <= h; y += grid) {
          ctx!.beginPath();
          ctx!.arc(x, y, 1.2, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      // Animated audit trace beams with glowing heads
      for (const b of beams) {
        if (b.axis === 'v') {
          const x = Math.min(w - grid, b.lane * grid);
          const span = h + b.len * 2;
          const headY = ((t * b.speed + b.offset) % span) - b.len;
          const tailY = headY - b.len;
          const grad = ctx!.createLinearGradient(x, headY, x, tailY);
          grad.addColorStop(0, b.color);
          grad.addColorStop(1, `${b.color}00`);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.moveTo(x, tailY);
          ctx!.lineTo(x, headY);
          ctx!.stroke();

          ctx!.beginPath();
          ctx!.arc(x, headY, 3, 0, Math.PI * 2);
          ctx!.fillStyle = b.color;
          ctx!.shadowColor = b.color;
          ctx!.shadowBlur = 10;
          ctx!.fill();
          ctx!.shadowBlur = 0;
        } else {
          const y = Math.min(h - grid, b.lane * grid);
          const span = w + b.len * 2;
          const raw = (((t * b.speed + b.offset) % span) + span) % span;
          const headX = raw - b.len;
          const tailX = headX - Math.sign(b.speed) * b.len;
          const grad = ctx!.createLinearGradient(headX, y, tailX, y);
          grad.addColorStop(0, b.color);
          grad.addColorStop(1, `${b.color}00`);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 2;
          ctx!.beginPath();
          ctx!.moveTo(tailX, y);
          ctx!.lineTo(headX, y);
          ctx!.stroke();

          ctx!.beginPath();
          ctx!.arc(headX, y, 2.8, 0, Math.PI * 2);
          ctx!.fillStyle = b.color;
          ctx!.shadowColor = b.color;
          ctx!.shadowBlur = 10;
          ctx!.fill();
          ctx!.shadowBlur = 0;
        }
      }

      if (!reduced) raf = window.requestAnimationFrame(render);
    };

    render(0);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 w-full h-full" />;
}

export function FeatureShowcaseCards() {
  return (
    <section aria-label="How It Works" className="space-y-8">
      <div className="max-w-2xl mx-auto text-center space-y-3">
        <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-[#111318]">
          Built for safe agentic workflows
        </h2>
        <p className="text-xs sm:text-sm text-iceMuted leading-relaxed">
          Combine deterministic policy rules, offline ML risk scoring, isolated sandbox dry-runs,
          and tamper-evident SHA-256 audit trails before any command reaches your real system.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Obsidian-Amber Hex Shield */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#0E0D09] border border-[#2A2414] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 38% 28%, rgba(217, 160, 28, 0.22), rgba(14, 13, 9, 0.96) 72%)',
            }}
          />
          <HexPulseCanvas />
          {/* Subtle top-right watermark shield */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 140"
            className="pointer-events-none absolute top-4 right-4 w-24 h-28 opacity-75"
          >
            <path
              d="M60 12L18 30v30c0 26 18 50 42 58 24-8 42-32 42-58V30L60 12z"
              fill="none"
              stroke="#EAB308"
              strokeOpacity="0.18"
              strokeWidth="4"
            />
            <path
              d="M60 16v97c21-8 37-29 37-53V34L60 16z"
              fill="#EAB308"
              fillOpacity="0.07"
            />
          </svg>

          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#241E0D]/90 border border-[#5B491A]/80 flex items-center justify-center text-[#FACC15] shadow-inner">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M12 4.5v15.8c3.2-1.3 5.5-4.7 5.5-8.7V7.2L12 4.5z"
                fill="currentColor"
                fillOpacity="0.85"
              />
            </svg>
          </div>

          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              Sandboxed dry-run isolation
            </h3>
            <p className="text-[13px] leading-relaxed text-[#A8A29E]">
              Test suspicious SQL and shell actions inside isolated Docker or local SQLite
              sandboxes with configurable policy guardrails.
            </p>
          </div>
        </article>

        {/* Card 2: Deep Midnight-Violet Gliding Agents */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#0F0B19] border border-[#2C2046] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 55% 26%, rgba(139, 92, 246, 0.25), rgba(15, 11, 25, 0.96) 72%)',
            }}
          />
          <FloatingAgentsCanvas />

          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#22183B]/90 border border-[#4E3880]/80 flex items-center justify-center text-[#E9D5FF]">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.1 6.1L20 10.2l-5.9 2.1L12 18.4l-2.1-6.1L4 10.2l5.9-2.1L12 2z" />
              <circle cx="18.5" cy="5.5" r="1.3" />
              <circle cx="6" cy="18" r="1.1" />
            </svg>
          </div>

          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              MCP interception &amp; ML scoring
            </h3>
            <p className="text-[13px] leading-relaxed text-[#A6A0B8]">
              Intercept tool calls from Antigravity, Cursor, and Claude Code automatically using
              policy rules and an offline ML risk classifier.
            </p>
          </div>
        </article>

        {/* Card 3: Midnight-Indigo Animated Audit Trace Grid */}
        <article className="relative overflow-hidden rounded-3xl min-h-[340px] p-6 sm:p-7 flex flex-col justify-between bg-[#080E1D] border border-[#1B2A4A] shadow-[0_12px_32px_rgba(15,23,42,0.14)] group transition-transform duration-300 hover:-translate-y-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 60% 30%, rgba(59, 130, 246, 0.22), rgba(8, 14, 29, 0.96) 74%)',
            }}
          />
          <AuditTracesCanvas />
          {/* Faint verified shield watermark top-right */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 140"
            className="pointer-events-none absolute top-4 right-4 w-24 h-28 opacity-80"
          >
            <path
              d="M60 14L20 31v29c0 25 17 48 40 56 23-8 40-31 40-56V31L60 14z"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.18"
              strokeWidth="4"
            />
            <path
              d="M44 66l12 12 22-24"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.22"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="relative z-10 w-11 h-11 rounded-xl bg-[#121D38]/90 border border-[#2B4374]/80 flex items-center justify-center text-[#93C5FD]">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path
                d="M12 3L5 6.2v5.4c0 4.6 3 8.8 7 10.2 4-1.4 7-5.6 7-10.2V6.2L12 3z"
                strokeLinejoin="round"
              />
              <path d="M9 12.2l2 2 4.2-4.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="relative z-10 space-y-2 pt-20">
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              Verifiable audit &amp; snapshots
            </h3>
            <p className="text-[13px] leading-relaxed text-[#94A3B8]">
              Review plain-English impact summaries with automatic pre-execution backups, 1-click
              rollback, and SHA-256 hash-chained logs.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
