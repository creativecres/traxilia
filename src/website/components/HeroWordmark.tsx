import React from 'react';
import {
  CAP,
  SHUTTER,
  approach,
  blades,
  clamp,
  glyphOf,
  layout,
  restPivot,
} from './ShutterGlyphFooter';

/**
 * Hero wordmark: the headline set in the geometric SVG alphabet shared with
 * the footer (MIT, Kedhareswer Naidu via 21st.dev). Letters slice open on
 * hover, flip on click, and one letter is a three-blade shutter whose pivot
 * follows the pointer. Gradient ink, staggered rise-in on mount.
 */

const f = (n: number): string => String(Math.round(n * 100) / 100);

export interface WordmarkLine {
  text: string;
  /** Index of the letter replaced by the shutter, -1 for none. */
  shutterAt?: number;
}

interface Props {
  lines: WordmarkLine[];
  className?: string;
}

const CSS =
  '.hwm{display:flex;flex-direction:column;align-items:center;gap:clamp(2px,1.2vw,14px)}' +
  '.hwm-svg{display:block;width:100%;height:auto;overflow:visible;fill:var(--hwm-ink,#00D6E6);filter:drop-shadow(0 0 22px rgba(0,214,230,0.28)) drop-shadow(0 0 46px rgba(255,62,199,0.14))}' +
  '.hwm-g{cursor:pointer}' +
  '.hwm-flip{transform-box:fill-box;transform-origin:50% 50%}' +
  '.hwm-flip.is-flip{animation:hwm-flip .7s cubic-bezier(.2,.8,.2,1)}' +
  '@keyframes hwm-flip{0%{transform:scaleY(1)}45%{transform:scaleY(-1)}100%{transform:scaleY(1)}}' +
  '.hwm-half{transition:transform .45s cubic-bezier(.2,.9,.25,1.15)}' +
  '.hwm-g:hover .hwm-up{transform:translate(5px,-1.5px)}' +
  '.hwm-g:hover .hwm-dn{transform:translate(-5px,1.5px)}' +
  '.hwm-sh polygon{transition:none}' +
  '.hwm-rise{animation:hwm-rise .9s cubic-bezier(.16,.84,.2,1) both;animation-delay:var(--hwm-d,0ms)}' +
  '@keyframes hwm-rise{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}' +
  '@media (prefers-reduced-motion: reduce){.hwm-rise{animation:none}.hwm-half,.hwm-flip{transition:none!important}}';

function Line({
  line,
  index,
  uid,
}: {
  line: WordmarkLine;
  index: number;
  uid: string;
}) {
  const word = line.text.toUpperCase();
  const shutterAt = line.shutterAt ?? -1;
  const { items, width } = React.useMemo(
    () => layout(word, shutterAt),
    [word, shutterAt]
  );
  const shutter = items.find((it) => it.shutter);

  const upId = `hwm-up-${uid}-${index}`;
  const dnId = `hwm-dn-${uid}-${index}`;
  const svgRef = React.useRef<SVGSVGElement>(null);
  const bladeRefs = React.useRef<(SVGPolygonElement | null)[]>([]);
  const letterRefs = React.useRef<(SVGGElement | null)[]>([]);
  const offsets = React.useRef<[number, number][]>([]);
  const ptr = React.useRef({ x: 0, y: 0, sx: 0, sy: 0, inside: false });
  const [turns, setTurns] = React.useState(0);
  const pivot = React.useRef<[number, number]>(restPivot(0));
  const [visible, setVisible] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setReduced(mq.matches);
    onMq();
    mq.addEventListener('change', onMq);
    return () => mq.removeEventListener('change', onMq);
  }, []);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !shutter) return;
    const io = new IntersectionObserver(
      ([e]) => setVisible(e.isIntersecting),
      { threshold: 0.2 }
    );
    io.observe(svg);
    return () => io.disconnect();
  }, [shutter]);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !visible) {
      const rest = restPivot(turns);
      pivot.current = rest;
      blades(rest[0], rest[1], turns).forEach((pts, i) => {
        bladeRefs.current[i]?.setAttribute('points', pts.map(f).join(' '));
      });
      // Letters settle back to their layout position.
      items.forEach((it, i) => {
        const el = letterRefs.current[i];
        if (el) el.setAttribute('transform', `translate(${f(it.x)} 0)`);
      });
      return;
    }
    let raf = 0;
    let last = performance.now();
    const rest = restPivot(turns);
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const p = ptr.current;

      // Shutter pivot eases toward the pointer (svg units, shutter-local).
      if (shutter) {
        const tx = p.inside ? clamp(p.x, 8, 92) : rest[0];
        const ty = p.inside ? clamp(p.y, 8, 92) : rest[1];
        const [x, y] = pivot.current;
        pivot.current = [approach(x, tx, 0.12, dt), approach(y, ty, 0.12, dt)];
        blades(pivot.current[0], pivot.current[1], turns).forEach((pts, i) => {
          bladeRefs.current[i]?.setAttribute('points', pts.map(f).join(' '));
        });
      }

      // Magnetic letters: each glyph drifts toward the pointer within a
      // radius, easing back when the pointer leaves.
      const R = Math.max(90, width * 0.09);
      items.forEach((it, i) => {
        const el = letterRefs.current[i];
        if (!el || it.ch.trim() === '') return;
        const g = glyphOf(it.ch);
        const cx = it.x + g.w / 2;
        const cy = CAP / 2;
        let tx = 0;
        let ty = 0;
        if (p.inside) {
          const dx = p.sx - cx;
          const dy = p.sy - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < R && dist > 0.01) {
            const inf = (1 - dist / R) * (1 - dist / R);
            tx = (dx / dist) * inf * 14;
            ty = (dy / dist) * inf * 10;
          }
        }
        let [ox, oy] = offsets.current[i] ?? [0, 0];
        const k = 1 - Math.pow(0.0001, dt);
        ox += (tx - ox) * k;
        oy += (ty - oy) * k;
        offsets.current[i] = [ox, oy];
        el.setAttribute('transform', `translate(${f(it.x + ox)} ${f(oy)})`);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shutter, visible, turns, items, width]);

  const onPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    const p = ptr.current;
    p.inside = e.type !== 'pointerleave';
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const scale = r.width / width || 1;
    p.sx = (e.clientX - r.left) / scale;
    p.sy = (e.clientY - r.top) / scale;
    if (!shutter) return;
    p.x = p.sx - shutter.x;
    p.y = p.sy;
  };

  const flip = (e: React.MouseEvent<SVGGElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    el.classList.remove('is-flip');
    void el.getBoundingClientRect();
    el.classList.add('is-flip');
  };

  const rest = restPivot(turns);

  return (
    <svg
      ref={svgRef}
      className="hwm-svg"
      viewBox={`0 0 ${f(width)} ${CAP}`}
      style={{ aspectRatio: `${width} / ${CAP}` }}
      aria-hidden="true"
      focusable="false"
      onPointerMove={onPointer}
      onPointerEnter={onPointer}
      onPointerLeave={onPointer}
    >
      <defs>
        <linearGradient
          id={`hwm-grad-${uid}-${index}`}
          gradientUnits="userSpaceOnUse"
          x1={0}
          y1={0}
          x2={width}
          y2={0}
        >
          {!reduced && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from={`${-width} 0`}
              to={`${width * 2} 0`}
              dur="7s"
              repeatCount="indefinite"
            />
          )}
          <stop offset="0%" stopColor="#00D6E6" />
          <stop offset="45%" stopColor="#FF3EC7" />
          <stop offset="75%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#3B82FF" />
        </linearGradient>
        <clipPath id={upId} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={-200} width={width + 80} height={252.6} />
        </clipPath>
        <clipPath id={dnId} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={51.4} width={width + 80} height={250} />
        </clipPath>
      </defs>
      {items.map((it, i) => {
        if (it.ch.trim() === '') return null;
        const rise = { '--hwm-d': `${index * 350 + i * 70}ms` } as React.CSSProperties;
        if (it.shutter) {
          return (
            <g
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
              transform={`translate(${f(it.x)} 0)`}
            >
              <g className="hwm-rise" style={rise}>
                <g className="hwm-g hwm-sh" onClick={() => setTurns((t) => t + 1)}>
                  <rect width={SHUTTER} height={CAP} fill="transparent" />
                  {blades(rest[0], rest[1], turns).map((pts, b) => (
                    <polygon
                      key={b}
                      ref={(el) => {
                        bladeRefs.current[b] = el;
                      }}
                      points={pts.map(f).join(' ')}
                      fill={`url(#hwm-grad-${uid}-${index})`}
                    />
                  ))}
                </g>
              </g>
            </g>
          );
        }
        const g = glyphOf(it.ch);
        const paths = g.d.map((p, k) => (
          <path key={k} d={p} fillRule="evenodd" fill={`url(#hwm-grad-${uid}-${index})`} />
        ));
        return (
          <g
            key={i}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            transform={`translate(${f(it.x)} 0)`}
          >
            <g className="hwm-rise" style={rise}>
              <g
                className="hwm-g hwm-flip"
                onClick={flip}
                onAnimationEnd={(e) => e.currentTarget.classList.remove('is-flip')}
              >
                <rect width={g.w} height={CAP} fill="transparent" />
                <g clipPath={`url(#${upId})`}>
                  <g className="hwm-half hwm-up">{paths}</g>
                </g>
                <g clipPath={`url(#${dnId})`}>
                  <g className="hwm-half hwm-dn">{paths}</g>
                </g>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export const HeroWordmark: React.FC<Props> = ({ lines, className = '' }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <span className={`hwm ${className}`} role="img" aria-label={lines.map((l) => l.text).join(' ')}>
      <style>{CSS}</style>
      {lines.map((line, i) => (
        <Line key={i} line={line} index={i} uid={uid} />
      ))}
    </span>
  );
};

export default HeroWordmark;
