import React from 'react';
import { Award, Compass, HeartHandshake } from 'lucide-react';
import { siteData } from '../data/siteData';

export const WhyChooseMe: React.FC = () => {
  const iconConfigs = [
    {
      icon: <Award className="w-7 h-7 text-[var(--azul)] stroke-[2]" key="award" />,
      boxClass: 'bg-[var(--azul-claro)] border-[var(--azul)]/15',
    },
    {
      icon: <Compass className="w-7 h-7 text-[var(--terracota)] stroke-[2]" key="compass" />,
      boxClass: 'bg-[var(--terracota-suave)] border-[var(--terracota)]/15',
    },
    {
      icon: <HeartHandshake className="w-7 h-7 text-[var(--verde)] stroke-[2]" key="handshake" />,
      boxClass: 'bg-[var(--verde-suave)] border-[var(--verde)]/15',
    },
  ];

  return (
    <section className="py-14 sm:py-20 bg-white border-t border-[var(--arena-borde)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
            Diferenciales Clave
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
            Por qué trabajar conmigo
          </h2>
          <p className="mt-3 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed">
            Un servicio inmobiliario estructurado sobre la confianza, la rigurosidad técnica y la cercanía humana.
          </p>
          <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-4 rounded-full" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {siteData.whyChooseMe.map((item, index) => {
            const config = iconConfigs[index] || iconConfigs[0];
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-[var(--arena-borde)] shadow-2xs hover:shadow-md hover:border-[var(--oro)]/70 transition-all flex flex-col items-center text-center group"
              >
                <div
                  className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-5 sm:mb-6 group-hover:scale-105 transition-transform border ${config.boxClass}`}
                >
                  {config.icon}
                </div>

                <h3 className="text-lg sm:text-xl font-bold text-[var(--azul)] mb-2.5 sm:mb-3">
                  {item.title}
                </h3>

                <p className="text-[var(--texto-secundario)] text-sm leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
