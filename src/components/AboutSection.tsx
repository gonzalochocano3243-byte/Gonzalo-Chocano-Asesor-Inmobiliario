import React from 'react';
import { Mail, Instagram, MessageCircle } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';
import { AgentPortraitAvatar } from './AgentBrandLogo';

export const AboutSection: React.FC = () => {
  const { logActivity } = useAuth();
  const whatsappUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    'Hola Gonzalo, estuve leyendo sobre tu asesoría inmobiliaria y me gustaría conversar contigo.'
  )}`;

  return (
    <section id="sobre-mi" className="py-14 sm:py-20 bg-white overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Column: Gonzalo Chocano Portrait */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm sm:max-w-md px-2 sm:px-0">
              <div className="absolute -inset-2 sm:-inset-4 bg-[var(--arena)]/30 border border-[var(--arena)]/65 rounded-3xl -rotate-2 -z-10" />

              <div className="relative rounded-2xl overflow-hidden shadow-xl border-4 border-white bg-white aspect-[3/4]">
                <AgentPortraitAvatar variant="card" className="w-full h-full object-top" />

                {siteData.agent.photo && (
                  <div className="absolute bottom-3 left-3 right-3 sm:bottom-4 sm:left-4 sm:right-4 p-3 sm:p-3.5 rounded-xl bg-white border border-[var(--arena-borde)] shadow-md">
                    <p className="text-sm font-bold text-[var(--azul)] leading-tight">
                      {siteData.agent.name}
                    </p>
                    <p className="text-xs font-semibold text-[var(--terracota)] mt-0.5">
                      {siteData.agent.title}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Narrative & Values */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
              Sobre mí
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
              {siteData.about.headline}
            </h2>
            <div className="w-12 h-0.5 bg-[var(--oro)] mt-3.5 mb-5 sm:mb-6 rounded-full" aria-hidden="true" />

            <div className="space-y-4 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed mb-7 sm:mb-8">
              <p className="text-[var(--texto-oscuro)] font-medium">
                {siteData.about.paragraphs[0]}
              </p>
              <p>{siteData.about.paragraphs[1]}</p>
            </div>

            {/* Direct Contact Links */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-4 border-t border-[var(--arena-borde)]">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logActivity({
                    eventType: 'whatsapp_click',
                    summary: 'Clic en WhatsApp desde sección Sobre mí',
                    section: 'Sobre mí',
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full text-white bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-sm font-semibold shadow-xs transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[var(--arena-clara)] shrink-0" />
                <span>Conversar por WhatsApp</span>
              </a>

              <a
                href={siteData.agent.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-[var(--azul)] bg-[var(--arena-clara)] border border-[var(--arena-borde)] hover:bg-[var(--arena-suave)] text-sm font-medium transition-colors"
              >
                <Instagram className="w-4 h-4 text-[var(--terracota)] shrink-0" />
                <span>{siteData.agent.instagram}</span>
              </a>

              <a
                href={`mailto:${siteData.agent.email}`}
                className="max-w-full inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full text-[var(--azul)] bg-[var(--arena-clara)] border border-[var(--arena-borde)] hover:bg-[var(--arena-suave)] text-sm font-medium transition-colors"
              >
                <Mail className="w-4 h-4 text-[var(--oro)] shrink-0" />
                <span className="truncate">{siteData.agent.email}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
