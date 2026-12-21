import React from 'react';
import { siteData } from '../data/siteData';

interface LogoProps {
  className?: string;
  showText?: boolean;
  agentName?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark' | 'white';
}

/**
 * Custom "G" House Emblem (Azul Azulejo + Terracota Colonial)
 */
export const AgentMonogramMark: React.FC<{
  className?: string;
  variant?: 'light' | 'dark' | 'black' | 'white';
}> = ({ className = 'w-10 h-10', variant = 'light' }) => {
  const isDarkBg = variant === 'dark';
  const isBlack = variant === 'black';
  const isWhite = variant === 'white';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${
        isDarkBg ? 'drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]' : ''
      } ${className}`}
    >
      <svg
        viewBox="0 0 432 486"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-hidden="true"
      >
        {/* Upper G arc */}
        <path
          d="M 11.1 234 A 231 231 0 0 1 410.9 84.5 L 352.4 139.0 A 151 151 0 0 0 91.2 234 Z"
          fill={isWhite ? '#FFFFFF' : isBlack ? '#000000' : isDarkBg ? 'var(--arena)' : 'var(--azul)'}
        />
        {/* Lower G + House Roof Cutout */}
        <path
          d="M 11.1 250 A 231 231 0 0 0 414 396.2 L 414 187 L 234 187 L 334 265 L 334 299 L 231 217 L 109.5 314.0 A 151 151 0 0 1 91.2 250 Z"
          fill={isWhite ? '#FFFFFF' : isBlack ? '#000000' : isDarkBg ? 'var(--oro)' : 'var(--rojo)'}
        />
      </svg>
    </span>
  );
};

export const AgentBrandLogo: React.FC<LogoProps> = ({
  className = '',
  showText = true,
  agentName = siteData.agent.name,
  size = 'md',
  variant = 'light',
}) => {
  const isSm = size === 'sm';
  const isDarkBg = variant === 'dark';
  const isWhite = variant === 'white';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <AgentMonogramMark
        variant={variant}
        className={`transition-transform group-hover:scale-105 ${
          isSm ? 'w-8 h-8' : 'w-10 h-10 sm:w-11 sm:h-11'
        }`}
      />

      {showText && (
        <div className="flex flex-col justify-center">
          <span
            className={`font-bold tracking-tight leading-tight transition-colors ${
              isWhite
                ? 'text-white'
                : isDarkBg
                ? 'text-white group-hover:text-[var(--arena)]'
                : 'text-[var(--azul)] group-hover:text-[var(--terracota)]'
            } ${isSm ? 'text-sm' : 'text-base sm:text-lg'}`}
          >
            {agentName}
          </span>
          <span
            className={`font-semibold tracking-[0.18em] uppercase leading-none mt-1 ${
              isWhite ? 'text-white' : isDarkBg ? 'text-[var(--arena)]' : 'text-[var(--rojo)]'
            } ${isSm ? 'text-[9.5px]' : 'text-[10px] sm:text-[11px]'}`}
          >
            ASESOR INMOBILIARIO
          </span>
        </div>
      )}
    </div>
  );
};

interface AgentPortraitAvatarProps {
  className?: string;
  variant?: 'card' | 'avatar';
}

export const AgentPortraitAvatar: React.FC<AgentPortraitAvatarProps> = ({
  className = '',
  variant = 'avatar',
}) => {
  const photo = siteData.agent.photo;
  if (photo) {
    return (
      <img
        src={photo}
        alt={`${siteData.agent.name} - ${siteData.agent.title}`}
        className={`object-cover object-top ${className}`}
      />
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-center select-none ${className}`}
        aria-label={`${siteData.agent.name} - ${siteData.agent.title}`}
      >
        <div
          className="absolute inset-4 rounded-xl border border-[var(--oro)]/35 pointer-events-none"
          aria-hidden="true"
        />
        <AgentMonogramMark className="w-20 h-20 sm:w-24 sm:h-24 mb-4 drop-shadow-xs" />
        <p className="text-lg sm:text-xl font-extrabold text-[var(--azul)] tracking-tight">
          {siteData.agent.name}
        </p>
        <p className="mt-1 text-[11px] font-semibold tracking-[0.2em] uppercase text-[var(--terracota)]">
          Asesor Inmobiliario
        </p>
        <div className="mt-4 w-12 h-px bg-[var(--oro)]" aria-hidden="true" />
        <p className="mt-3 text-xs text-[var(--texto-secundario)] max-w-[220px] px-4">
          Espacio reservado para fotografía profesional personal
        </p>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center bg-[var(--azul)] text-[var(--arena-clara)] font-extrabold tracking-tight border border-[var(--oro)]/60 select-none ${className}`}
      aria-label={siteData.agent.name}
    >
      GC
    </div>
  );
};

