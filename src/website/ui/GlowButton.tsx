import React from 'react';

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const GlowButton: React.FC<GlowButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-4 py-2 text-xs gap-1.5',
    md: 'px-6 py-2.5 text-sm gap-2',
    lg: 'px-8 py-3.5 text-base gap-2.5 font-semibold',
  }[size];

  if (variant === 'primary') {
    return (
      <button
        type="button"
        className={`group relative inline-flex items-center justify-center rounded-full font-bold text-white transition-all duration-300 hover:scale-[1.03] active:scale-[0.98] ${sizeClasses} ${className}`}
        {...props}
      >
        {/* Ambient Glow */}
        <span className="absolute -inset-1 rounded-full bg-gradient-to-r from-[#FF3EC7] via-[#A855F7] to-[#00D6E6] opacity-70 blur-md transition-all duration-300 group-hover:opacity-100 group-hover:blur-lg" />
        
        {/* Main Pill Surface */}
        <span className="relative flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF3EC7] via-[#9333EA] to-[#00D6E6] px-6 py-2.5 shadow-lg shadow-purple-900/40">
          <span>{children}</span>
          {icon && <span className="transition-transform duration-300 group-hover:translate-x-0.5">{icon}</span>}
        </span>
      </button>
    );
  }

  if (variant === 'secondary') {
    return (
      <button
        type="button"
        className={`group relative inline-flex items-center justify-center rounded-full font-semibold text-white/90 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] hover:text-white ${sizeClasses} ${className}`}
        {...props}
      >
        <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-white/10 to-white/20 opacity-0 blur-sm transition-opacity duration-300 group-hover:opacity-100" />
        <span className="relative flex items-center justify-center gap-2 rounded-full border border-white/20 bg-[#0E1333]/90 px-6 py-2.5 backdrop-blur-md transition-colors duration-300 group-hover:border-cyan-400/50 group-hover:bg-[#141B45]">
          <span>{children}</span>
          {icon && <span className="text-cyan-400 transition-transform duration-300 group-hover:translate-x-0.5">{icon}</span>}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center rounded-full font-medium transition-colors ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
      {icon}
    </button>
  );
};

