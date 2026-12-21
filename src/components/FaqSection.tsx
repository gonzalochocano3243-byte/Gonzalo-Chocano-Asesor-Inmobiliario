import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

export const FaqSection: React.FC = () => {
  const { logActivity } = useAuth();
  const [openId, setOpenId] = useState<string | null>('faq-1');

  const toggleAccordion = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="preguntas-frecuentes" className="py-14 sm:py-20 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
            Dudas Habituales
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
            Preguntas Frecuentes
          </h2>
          <p className="mt-3 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed">
            Respuestas directas y transparentes sobre el proceso de compra, venta y alquiler en el mercado inmobiliario peruano.
          </p>
          <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-4 rounded-full" aria-hidden="true" />
        </div>

        {/* Accordion list */}
        <div className="space-y-3 sm:space-y-4">
          {siteData.faqs.map((faq) => {
            const isOpen = openId === faq.id;

            return (
              <div
                key={faq.id}
                className={`bg-white rounded-2xl border overflow-hidden transition-all duration-200 ${
                  isOpen
                    ? 'border-[var(--azul)]/45 shadow-sm'
                    : 'border-[var(--arena-borde)] shadow-2xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleAccordion(faq.id)}
                  className="w-full px-4 py-4 sm:px-6 sm:py-5 text-left flex items-center justify-between gap-3 sm:gap-4 hover:bg-[var(--arena-suave)]/40 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span className="font-bold text-[var(--azul)] text-sm sm:text-lg leading-snug">
                    {faq.question}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen
                        ? 'rotate-180 bg-[var(--azul)] text-white'
                        : 'bg-[var(--arena-clara)] text-[var(--azul)] border border-[var(--arena-borde)]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-5 pt-2 sm:px-6 sm:pb-6 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed border-t border-[var(--arena-borde)]/50 animate-in fade-in duration-200">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Additional support callout */}
        <div className="mt-10 sm:mt-12 p-5 sm:p-6 rounded-2xl bg-[var(--rojo)] text-white border border-[var(--rojo-hover)] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
          <div className="text-center sm:text-left">
            <h3 className="font-bold text-white text-sm">¿Tienes una pregunta que no figura aquí?</h3>
            <p className="text-xs text-white mt-1">
              Escríbeme directamente por WhatsApp y te responderé con la información que necesitas.
            </p>
          </div>
          <a
            href={`https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
              'Hola Gonzalo, tengo una consulta inmobiliaria que quisiera hacerte.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              logActivity({
                eventType: 'whatsapp_click',
                summary: 'Clic en WhatsApp desde Preguntas Frecuentes',
                section: 'Preguntas frecuentes',
              })
            }
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full text-[var(--rojo)] bg-white hover:bg-[var(--arena-suave)] text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
          >
            Hacer mi consulta
          </a>
        </div>
      </div>
    </section>
  );
};
