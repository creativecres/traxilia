import React from 'react';

interface GoldenRatioGridProps {
  visible: boolean;
}

export const GoldenRatioGrid: React.FC<GoldenRatioGridProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center overflow-hidden">
      <svg
        className="w-full h-full max-w-[1400px] max-h-[900px] opacity-40 transition-opacity duration-300"
        viewBox="0 0 1000 618"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="goldenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Outer Frame */}
        <rect
          x="1"
          y="1"
          width="998"
          height="616"
          fill="none"
          stroke="url(#goldenGrad)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Primary Golden Ratio Division Lines (38.2% and 61.8%) */}
        {/* Vertical lines */}
        <line x1="382" y1="0" x2="382" y2="618" stroke="#00f0ff" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="618" y1="0" x2="618" y2="618" stroke="#00f0ff" strokeWidth="1" strokeDasharray="3 3" />

        {/* Horizontal lines */}
        <line x1="0" y1="236" x2="1000" y2="236" stroke="#00f0ff" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="0" y1="382" x2="1000" y2="382" stroke="#00f0ff" strokeWidth="1" strokeDasharray="3 3" />

        {/* Harmonic Diagonals */}
        <line x1="0" y1="0" x2="1000" y2="618" stroke="#3b82f6" strokeWidth="0.75" strokeDasharray="2 4" opacity="0.6" />
        <line x1="1000" y1="0" x2="0" y2="618" stroke="#3b82f6" strokeWidth="0.75" strokeDasharray="2 4" opacity="0.6" />

        {/* Golden Circles at Power Centers */}
        {/* Center Golden Circle */}
        <circle cx="500" cy="309" r="191" fill="none" stroke="#f59e0b" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="500" cy="309" r="309" fill="none" stroke="#f59e0b" strokeWidth="1" strokeDasharray="5 5" opacity="0.7" />
        <circle cx="500" cy="309" r="118" fill="none" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />

        {/* Golden Intersection Nodes */}
        <circle cx="382" cy="236" r="4" fill="#00f0ff" />
        <circle cx="618" cy="236" r="4" fill="#00f0ff" />
        <circle cx="382" cy="382" r="4" fill="#00f0ff" />
        <circle cx="618" cy="382" r="4" fill="#00f0ff" />

        {/* Fibonacci Spiral Path approximation */}
        <path
          d="M 618,382 A 236,236 0 0,0 382,146 A 382,382 0 0,0 0,528"
          fill="none"
          stroke="#00f0ff"
          strokeWidth="1.5"
          opacity="0.5"
          strokeDasharray="6 3"
        />
      </svg>
    </div>
  );
};
