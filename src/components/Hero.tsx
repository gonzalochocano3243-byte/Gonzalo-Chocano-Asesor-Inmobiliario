import React from 'react';
import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';
import { AgentMonogramMark } from './AgentBrandLogo';

interface HeroProps {
  onOpenSearchModal: () => void;
  onOpenAdminPanel?: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenSearchModal, onOpenAdminPanel }) => {
  const { user, profile, isAdmin, openAuthModal } = useAuth();

  const handleScrollToProperties = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const elem = document.querySelector('#propiedades');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const coverageLocations = [
    'Miraflores',
    'San Isidro',
    'Santiago de Surco',
    'San Borja',
    'Barranco',
    'La Molina',
    'Magdalena del Mar',
    'Jesús María',
    'San Miguel',
    'Lince',
    'Pueblo Libre',
    'Surquillo',
    'Cieneguilla',
    'Chorrillos',
    'Playas del Sur (Asia / Punta Hermosa)',
    'Arequipa',
    'Cusco',
    'Trujillo',
    'Piura',
    'Chiclayo',
    'Huancayo',
    'Provincias en todo el Perú',
  ];

  return (
    <section id="inicio" className="flex flex-col">
      {/* 1. Hero Cover Banner with Image reaching all 4 corners */}
      <div className="relative min-h-[460px] sm:min-h-[500px] lg:min-h-[550px] xl:min-h-[600px] bg-slate-900 flex flex-col justify-center overflow-hidden">
        {/* 100% Full-bleed background image reaching all corners and edges */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src={siteData.hero.backgroundImage}
            alt="Propiedad moderna y vista al mar en Lima, Perú"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover object-center scale-100"
          />

          {/* Directional gradient scrim feathered away from the top strip so the black brand lockup sits directly over the bright photo */}
          <div className="absolute inset-0 pointer-events-none [mask-image:linear-gradient(to_bottom,transparent_12%,rgba(0,0,0,0.85)_28%,black_42%,black_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_12%,rgba(0,0,0,0.85)_28%,black_42%,black_100%)]">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/55 to-slate-950/15 sm:from-slate-950/82 sm:via-slate-950/42 sm:to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
          </div>
        </div>

        {/* Unified Responsive Top Bar (Logo left + Auth links right) so narrow phones never collide */}
        <div className="absolute top-0 left-0 right-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 flex items-center justify-between gap-2">
            {/* Top-left Brand Logo & Name (visible when header is hidden at top of page) */}
            <div className="flex items-center gap-2.5 sm:gap-3 select-none min-w-0">
              <AgentMonogramMark variant="black" className="w-9 h-9 sm:w-11 sm:h-11" />
              <div className="flex flex-col justify-center min-w-0">
                <span className="font-bold text-black tracking-tight leading-tight text-xs sm:text-base truncate">
                  {siteData.agent.name}
                </span>
                <span className="font-semibold tracking-[0.18em] text-black uppercase leading-none text-[9px] sm:text-[10.5px] mt-0.5">
                  ASESOR INMOBILIARIO
                </span>
              </div>
            </div>

            {/* Top-right Auth Text Links (visible when header is hidden at top of page) */}
            <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="min-h-[36px] inline-flex items-center text-xs sm:text-sm font-semibold text-black hover:text-[var(--rojo)] hover:underline underline-offset-4 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Iniciar sesión
                  </button>
                  <span className="h-3.5 w-px bg-black/35" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="min-h-[36px] inline-flex items-center text-xs sm:text-sm font-semibold text-black hover:text-[var(--rojo)] hover:underline underline-offset-4 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Registrarse
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 sm:gap-3">
                  {isAdmin && onOpenAdminPanel && (
                    <button
                      type="button"
                      onClick={onOpenAdminPanel}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-full bg-white text-black border border-black/20 hover:bg-black hover:text-white text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap"
                      title="Panel exclusivo de Administrador"
                      aria-label="Abrir Panel exclusivo de Administrador"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span className="hidden sm:inline">Panel</span>
                    </button>
                  )}
                  <span className="text-xs sm:text-sm font-semibold text-black max-w-[115px] sm:max-w-none truncate">
                    Hola, {profile?.displayName?.split(' ')[0] || 'Usuario'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Container */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 lg:pt-32 pb-12 sm:pb-16 w-full flex flex-col justify-center">
          <div className="w-full max-w-3xl py-2 animate-in fade-in duration-300">
            {/* Main Headline directly on the image */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold text-white tracking-tight leading-[1.12] mb-4 sm:mb-5 text-balance drop-shadow-md">
              {siteData.hero.title}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg lg:text-xl text-white font-normal mb-6 sm:mb-8 max-w-xl leading-relaxed drop-shadow-xs">
              {siteData.hero.subtitle}
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href="#propiedades"
                onClick={handleScrollToProperties}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-full text-white font-semibold bg-[var(--rojo)] border border-[var(--rojo)] hover:bg-[var(--rojo-hover)] hover:border-[var(--rojo-hover)] transition-all text-sm whitespace-nowrap shadow-md"
              >
                <span>Ver propiedades</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </a>

              <button
                type="button"
                onClick={onOpenSearchModal}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-full text-white font-medium bg-white/10 border border-white/55 hover:border-[var(--arena)] hover:bg-white/20 transition-all text-sm whitespace-nowrap backdrop-blur-xs cursor-pointer"
              >
                <Search className="w-4 h-4 text-[var(--arena)] shrink-0" />
                <span>Búsqueda a medida</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle architectural trim separating hero cover from white canvas */}
      <div
        className="h-[2px] w-full bg-gradient-to-r from-[var(--azul)] via-[var(--oro)] to-[var(--terracota)]"
        aria-hidden="true"
      />

      {/* 2. Ruleta de distritos infinita ubicada POR FUERA de la imagen */}
      <div className="w-full bg-white py-3.5 sm:py-4 overflow-hidden border-b border-[var(--arena-borde)]">
        <div
          className="relative w-full overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)',
          }}
        >
          <div className="flex w-max animate-marquee-slow items-center gap-8 sm:gap-10 whitespace-nowrap text-[var(--azul)] text-sm sm:text-base font-semibold tracking-wide select-none">
            {/* Primer bloque de distritos */}
            {coverageLocations.map((loc, idx) => (
              <span key={`strip-1-${idx}`} className="inline-flex items-center gap-6 sm:gap-8">
                <span>{loc}</span>
                <span className="text-[var(--oro)] text-sm">✦</span>
              </span>
            ))}

            {/* Segundo bloque idéntico para crear el loop infinito perfecto sin saltos */}
            {coverageLocations.map((loc, idx) => (
              <span key={`strip-2-${idx}`} className="inline-flex items-center gap-6 sm:gap-8">
                <span>{loc}</span>
                <span className="text-[var(--oro)] text-sm">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
