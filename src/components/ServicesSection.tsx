import React from 'react';
import { Key, Tag, Building2, Calculator, FileCheck, Banknote, ArrowRight } from 'lucide-react';
import { siteData } from '../data/siteData';

interface ServicesSectionProps {
  onOpenSearchModal: () => void;
  onOpenSellModal: () => void;
  onOpenRentalModal: () => void;
  onOpenAppraisalModal: () => void;
  onOpenLegalModal: () => void;
  onOpenFinancingModal: () => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onOpenSearchModal,
  onOpenSellModal,
  onOpenRentalModal,
  onOpenAppraisalModal,
  onOpenLegalModal,
  onOpenFinancingModal,
}) => {
  const getIconConfig = (serviceId: string) => {
    switch (serviceId) {
      case 'compra':
        return {
          icon: <Key className="w-6 h-6 text-[var(--azul)] stroke-[2]" />,
          boxClass: 'bg-[var(--azul-claro)] border-[var(--azul)]/15',
        };
      case 'venta':
        return {
          icon: <Tag className="w-6 h-6 text-[var(--terracota)] stroke-[2]" />,
          boxClass: 'bg-[var(--terracota-suave)] border-[var(--terracota)]/15',
        };
      case 'alquiler':
        return {
          icon: <Building2 className="w-6 h-6 text-[var(--verde)] stroke-[2]" />,
          boxClass: 'bg-[var(--verde-suave)] border-[var(--verde)]/15',
        };
      case 'tasacion':
        return {
          icon: <Calculator className="w-6 h-6 text-[var(--oro)] stroke-[2]" />,
          boxClass: 'bg-[var(--oro-suave)] border-[var(--oro)]/25',
        };
      case 'legal':
        return {
          icon: <FileCheck className="w-6 h-6 text-[var(--morado)] stroke-[2]" />,
          boxClass: 'bg-[var(--morado-suave)] border-[var(--morado)]/15',
        };
      case 'financiamiento':
        return {
          icon: <Banknote className="w-6 h-6 text-[var(--azul)] stroke-[2]" />,
          boxClass: 'bg-[var(--arena)]/30 border-[var(--arena)]/70',
        };
      default:
        return {
          icon: <Key className="w-6 h-6 text-[var(--oro)] stroke-[2]" />,
          boxClass: 'bg-[var(--oro-suave)] border-[var(--oro)]/20',
        };
    }
  };

  return (
    <section id="servicios" className="py-14 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
            Servicios Inmobiliarios Integrales
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
            Soluciones completas para cada necesidad inmobiliaria
          </h2>
          <p className="mt-3 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed">
            Te acompaño en cada etapa del camino con asesoramiento transparente, criterio técnico y atención personalizada.
          </p>
          <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-4 rounded-full" aria-hidden="true" />
        </div>

        {/* 6 Services Grid (3 cols on desktop, 2 on tablet, 1 on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {siteData.services.map((service) => {
            const isClickable = service.isActionable;
            const iconConfig = getIconConfig(service.id);
            const handleCardClick =
              service.id === 'compra'
                ? onOpenSearchModal
                : service.id === 'venta'
                ? onOpenSellModal
                : service.id === 'alquiler'
                ? onOpenRentalModal
                : service.id === 'tasacion'
                ? onOpenAppraisalModal
                : service.id === 'legal'
                ? onOpenLegalModal
                : service.id === 'financiamiento'
                ? onOpenFinancingModal
                : undefined;

            return (
              <div
                key={service.id}
                role={isClickable ? 'button' : undefined}
                tabIndex={isClickable ? 0 : undefined}
                onClick={isClickable ? handleCardClick : undefined}
                onKeyDown={
                  isClickable && handleCardClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick();
                        }
                      }
                    : undefined
                }
                className={`bg-white rounded-2xl p-5 sm:p-7 border border-[var(--arena-borde)] shadow-2xs transition-all duration-300 flex flex-col justify-between focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--azul)] ${
                  isClickable
                    ? 'cursor-pointer hover:border-[var(--terracota)]/55 hover:shadow-lg hover:-translate-y-1 active:scale-[0.99]'
                    : 'hover:border-[var(--azul)]/40 hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div>
                  <div
                    className={`w-12 h-12 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center mb-4 sm:mb-5 border ${iconConfig.boxClass}`}
                  >
                    {iconConfig.icon}
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-[var(--azul)] mb-2.5 sm:mb-3 flex items-center justify-between">
                    <span>{service.title}</span>
                  </h3>

                  <p className="text-[var(--texto-secundario)] text-sm leading-relaxed mb-5 sm:mb-6">
                    {service.description}
                  </p>
                </div>

                {isClickable && (
                  <div className="pt-4 border-t border-[var(--arena-borde)]/60 flex items-center gap-2 text-[var(--terracota)] font-semibold text-sm group">
                    <span className="group-hover:underline">{service.actionText}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
