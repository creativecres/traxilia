import React, { useEffect, useRef } from 'react';
import { useThemeStore } from '../../store/themeStore';

/**
 * Interactive vector field for the TRAXELIA hero: flowing cubic Bézier
 * strokes whose control points are gently pulled toward the pointer,
 * like nodes under a magnetic field. Pure SVG + rAF, no dependencies.
 * Static single frame under prefers-reduced-motion.
 */

const CURVES = 9;
const COLS = ['#00D6E6', '#38BDF8', '#A855F7', '#FF3EC7', '#818CF8'];

interface Curve {
  /** base y position 0..1 across the height */
  base: number;
  /** phase offset for the drift */
  phase: number;
  /** stroke width */
  w: number;
  color: string;
  /** vertical amplitude of the drift */
  amp: number;
}

const buildCurves = (): Curve[] =>
  Array.from({ length: CURVES }, (_, i) => ({
    base: 0.18 + (i / (CURVES - 1)) * 0.64,
    phase: i * 1.7,
    w: i % 3 === 0 ? 2.4 : 1.4,
    color: COLS[i % COLS.length],
    amp: 26 + (i % 4) * 9,
  }));

export const VectorField: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const nodeRefs = useRef<(SVGRectElement | null)[]>([]);
  const ptr = useRef({ x: 0.5, y: 0.5, inside: false });
  const smooth = useRef({ x: 0.5, y: 0.5 });
  const time = useRef(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    let visible = true;

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        } else {
          cancelAnimationFrame(raf);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(svg);

    const curves = buildCurves();

    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      time.current += dt;
      const tt = time.current;

      const r = svg.getBoundingClientRect();
      const W = r.width || 1;
      const H = r.height || 1;

      // Ease the pointer influence.
      const k = 1 - Math.pow(0.0015, dt);
      smooth.current.x += (ptr.current.x - smooth.current.x) * k;
      smooth.current.y += (ptr.current.y - smooth.current.y) * k;
      const px = smooth.current.x * W;
      const py = smooth.current.y * H;
      const influence = ptr.current.inside && !reduced ? 1 : 0;

      curves.forEach((c, i) => {
        const path = pathRefs.current[i];
        if (!path) return;
        // Four anchor points across the width; each drifts on its own
        // sine and is pulled toward the pointer within a radius.
        const pts: [number, number][] = [];
        for (let s = 0; s <= 4; s++) {
          const x = (s / 4) * W;
          const drift =
            Math.sin(tt * 0.35 + c.phase + s * 0.9) * c.amp +
            Math.sin(tt * 0.13 + c.phase * 2 + s * 0.4) * c.amp * 0.6;
          let y = c.base * H + drift;
          // Magnetic pull: nodes near the pointer bend toward it.
          const dx = x - px;
          const dy = y - py;
          const dist = Math.hypot(dx, dy);
          const radius = Math.min(W, H) * 0.22;
          if (dist < radius && dist > 0.001) {
            const f = influence * (1 - dist / radius) * 46;
            y += (py - y) * (f / Math.max(dist, 1)) * 0.28;
          }
          pts.push([x, y]);
        }
        // Smooth cubic through the anchors (Catmull-Rom -> Bezier).
        let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let s = 0; s < 4; s++) {
          const p0 = pts[Math.max(0, s - 1)];
          const p1 = pts[s];
          const p2 = pts[s + 1];
          const p3 = pts[Math.min(4, s + 2)];
          const c1x = p1[0] + (p2[0] - p0[0]) / 6;
          const c1y = p1[1] + (p2[1] - p0[1]) / 6;
          const c2x = p2[0] - (p3[0] - p1[0]) / 6;
          const c2y = p2[1] - (p3[1] - p1[1]) / 6;
          d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
        }
        path.setAttribute('d', d);

        // Anchor nodes: small squares riding the curve at s=2.
        const node = nodeRefs.current[i];
        if (node) {
          const nx = pts[2][0];
          const ny = pts[2][1];
          node.setAttribute('x', (nx - 3.5).toFixed(1));
          node.setAttribute('y', (ny - 3.5).toFixed(1));
          node.setAttribute('opacity', (0.35 + influence * 0.45).toFixed(2));
        }
      });

    };

    const tick = (t: number) => {
      frame(t);
      raf = requestAnimationFrame(tick);
    };

    // Track the pointer on the hero section (parent), not the svg itself.
    const host = svg.closest('section') ?? svg.parentElement;
    const onMove = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect();
      ptr.current.x = (e.clientX - r.left) / Math.max(r.width, 1);
      ptr.current.y = (e.clientY - r.top) / Math.max(r.height, 1);
      ptr.current.inside = true;
    };
    const onLeave = () => {
      ptr.current.inside = false;
    };
    host?.addEventListener('pointermove', onMove, { passive: true });
    host?.addEventListener('pointerleave', onLeave);

    if (reduced) {
      // One static frame, no loop, no pointer influence.
      ptr.current.inside = false;
      smooth.current = { x: 0.5, y: 0.5 };
      frame(performance.now());
    } else {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      host?.removeEventListener('pointermove', onMove);
      host?.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const curves = React.useMemo(buildCurves, []);
  const opacity = isDark ? 0.5 : 0.4;

  return (
    <svg
      ref={svgRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vf-stroke" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#00D6E6" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#A855F7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FF3EC7" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {curves.map((c, i) => (
        <g key={i}>
          <path
            ref={(el) => {
              pathRefs.current[i] = el;
            }}
            fill="none"
            stroke={i % 2 === 0 ? 'url(#vf-stroke)' : c.color}
            strokeWidth={c.w}
            strokeLinecap="round"
            opacity={0.5 + (i % 3) * 0.15}
            vectorEffect="non-scaling-stroke"
          />
          <rect
            ref={(el) => {
              nodeRefs.current[i] = el;
            }}
            width="7"
            height="7"
            fill={c.color}
            opacity="0.6"
          />
        </g>
      ))}
    </svg>
  );
};

export default VectorField;
