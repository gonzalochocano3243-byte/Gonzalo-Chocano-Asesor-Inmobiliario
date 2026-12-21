import React, { useState, useEffect } from 'react';
import {
  X,
  Banknote,
  Landmark,
  Lightbulb,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  MessageCircle,
  Calculator,
  Sparkles,
} from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface FinancingGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FinancingGuideModal: React.FC<FinancingGuideModalProps> = ({ isOpen, onClose }) => {
  const { logActivity } = useAuth();
  const [openCaseIndex, setOpenCaseIndex] = useState<number | null>(0);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setOpenCaseIndex(0);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const partnerBanks = [
    {
      name: 'BCP (Banco de Crédito)',
      badge: 'Ideal Cuenta Sueldo',
      color: 'bg-[var(--azul-claro)] text-[var(--azul)] border-[var(--arena-borde)]',
      bestFor: 'Trabajadores dependientes con haberes en BCP o compras de vivienda tradicional.',
      highlights: [
        'Precalificación rápida si recibes tu sueldo en el banco.',
        'Planes flexibles en soles y financiamiento para primera o segunda vivienda.',
      ],
    },
    {
      name: 'BBVA Perú',
      badge: 'Compra de deuda / Mixto',
      color: 'bg-[var(--arena-clara)] text-[var(--azul)] border-[var(--arena-borde)]',
      bestFor: 'Ingresos combinados (5ta + 4ta categoría), compra de deuda o negociación de tasa.',
      highlights: [
        'Muy competitivo igualando cartas de aprobación de otros bancos.',
        'Acepta sustento de ingresos mancomunados y amortizaciones sin penalidad.',
      ],
    },
    {
      name: 'Interbank',
      badge: 'Ágil / MiVivienda',
      color: 'bg-[var(--verde-suave)] text-[var(--verde)] border-[var(--verde)]/25',
      bestFor: 'Jóvenes profesionales, departamentos de estreno/planos y Crédito MiVivienda.',
      highlights: [
        'Proceso ágil para Bono del Buen Pagador (BBP) y proyectos financiados.',
        'Evaluación rápida por canal digital y opción de Ahorro Casa.',
      ],
    },
    {
      name: 'Scotiabank',
      badge: 'Perfiles corporativos',
      color: 'bg-[var(--terracota-suave)] text-[var(--terracota)] border-[var(--terracota)]/25',
      bestFor: 'Ejecutivos, ingresos consolidados o compra de propiedades de ticket medio-alto.',
      highlights: [
        'Buenas condiciones para créditos en soles o dólares (si ganas en USD).',
        'Opciones de tasa fija y evaluación patrimonial favorable.',
      ],
    },
    {
      name: 'BanBif y Bancos Especializados',
      badge: 'Independientes / Tasas',
      color: 'bg-[var(--oro-suave)] text-[var(--azul)] border-[var(--oro)]/35',
      bestFor: 'Empresarios independientes, rentistas o clientes que buscan mejores tasas de captación.',
      highlights: [
        'Suelen ofrecer tasas muy competitivas para captar nuevos clientes.',
        'Mayor apertura para sustentar ingresos de negocios propios o recibos por honorarios.',
      ],
    },
  ];

  const whichBankTips = [
    {
      title: '1. Si eres dependiente (planilla / 5ta categoría)',
      text: 'Te conviene cotizar primero en el banco donde depositan tu sueldo (suelen darte tasa preferencial) y pedir al menos 2 simulaciones más (por ejemplo BBVA o Interbank) para que compitan por tu crédito.',
    },
    {
      title: '2. Si eres independiente o empresario (4ta categoría / RUC)',
      text: 'Te conviene trabajar con bancos que evalúen tu flujo real (PDT, estados de cuenta de últimos 6–12 meses) o utilizar la modalidad "Ahorro Casa / Programado" durante 6 meses para demostrar capacidad de cuota.',
    },
    {
      title: '3. Si compras tu primera vivienda dentro del rango MiVivienda',
      text: 'Prioriza entidades con convenio activo del Fondo MiVivienda (como Interbank, BCP o BBVA) para acceder al Bono del Buen Pagador y reducir el monto total a financiar.',
    },
    {
      title: '4. Regla de oro de moneda: ¿Soles o Dólares?',
      text: 'Elige siempre el crédito en la misma moneda en la que percibes la mayor parte de tus ingresos. Si ganas en soles, financia en soles aunque el precio de venta esté publicado en dólares.',
    },
  ];

  const whatIfCases = [
    {
      question: '¿Qué pasa si un banco me da una tasa más alta que otro?',
      answer:
        'Solicita una Carta de Aprobación o simulación formal con la TCEA más baja y preséntala a tu banco principal. La mayoría de bancos tiene áreas de retención dispuestas a bajar o igualar la tasa para no perder tu crédito hipotecario.',
    },
    {
      question: '¿Qué pasa si quiero usar el 25% de mi AFP para la cuota inicial?',
      answer:
        'Si estás comprando tu primer inmueble (sin haber sido propietario anteriormente según la normativa vigente), puedes solicitar ante el banco la Carta de Conformidad para retirar hasta el 25% de tu fondo de AFP y aplicarlo a la cuota inicial o amortización.',
    },
    {
      question: '¿Qué pasa si tengo otras deudas (tarjetas de crédito o préstamo vehicular)?',
      answer:
        'Los bancos calculan tu capacidad de endeudamiento sumando todas tus cuotas vigentes; idealmente la cuota hipotecaria + otras deudas no debe superar el 30%–40% de tus ingresos netos. Conviene liquidar cuotas pequeñas o bajar líneas usadas 3 a 6 meses antes de evaluar.',
    },
    {
      question: '¿Qué pasa si no me alcanza solo con mis ingresos?',
      answer:
        'Puedes unir ingresos como sociedad conyugal, conviviente o copropietario (en algunos bancos incluso con padres, hermanos o pareja según sus políticas), sumando ambas capacidades de pago para calificar a un monto mayor.',
    },
    {
      question: '¿Qué pasa si quiero cancelar o adelantar cuotas antes de tiempo?',
      answer:
        'En Perú, por normativa de la SBS, todos los créditos hipotecarios permiten realizar pagos anticipados (amortizaciones) parciales o totales en cualquier momento sin penalidades, pudiendo elegir reducir el monto de la cuota o acortar el plazo del crédito.',
    },
  ];

  const handleGoToCalculator = () => {
    onClose();
    setTimeout(() => {
      const calcEl = document.getElementById('calculadora');
      if (calcEl) {
        calcEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  };

  const whatsappUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    'Hola Gonzalo, estuve revisando la guía de financiamiento y bancos en tu web y me gustaría que me ayudes a evaluar qué banco me conviene para mi crédito hipotecario.'
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl border border-[var(--arena-borde)] overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Acompañamiento en financiamiento hipotecario"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0 border border-[var(--arena-borde)]">
              <Banknote className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                Acompañamiento en Financiamiento
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Bancos con los que trabajamos, cómo elegir el que más te conviene y casos frecuentes
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-full text-slate-400 hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Cerrar guía de financiamiento"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6">
          {/* 1. Bancos con los que trabajamos */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <Landmark className="w-4 h-4 text-[var(--oro)]" />
              <span>1. Bancos con los que trabajamos y en qué destaca cada uno</span>
            </h3>

            <div className="space-y-2.5">
              {partnerBanks.map((bank, idx) => (
                <div
                  key={idx}
                  className="p-3.5 sm:p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-extrabold text-[var(--azul)]">
                      {bank.name}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${bank.color}`}>
                      {bank.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700">
                    <strong className="text-slate-900">Recomendado para:</strong> {bank.bestFor}
                  </p>
                  <ul className="space-y-1">
                    {bank.highlights.map((hl, hIdx) => (
                      <li key={hIdx} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--verde)] shrink-0 mt-0.5" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* 2. ¿Cuál te convendría según tu perfil? */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--oro)]" />
              <span>2. ¿Cuál banco te conviene más y qué considerar?</span>
            </h3>
            <div className="space-y-2.5">
              {whichBankTips.map((tip, idx) => (
                <div key={idx} className="bg-white p-3 rounded-xl border border-[var(--arena-borde)]">
                  <span className="text-xs font-bold text-[var(--azul)] block mb-0.5">{tip.title}</span>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{tip.text}</p>
                </div>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-[var(--oro-suave)] border border-[var(--oro)]/35 text-[11px] text-slate-700 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-[var(--oro)] shrink-0 mt-0.5" />
              <span>
                <strong>Tip clave:</strong> Al comparar bancos, no mires solo la <strong>TEA</strong>; compara siempre la <strong>TCEA</strong> (incluye seguro de desgravamen, seguro del inmueble y comisiones) y contempla tener ahorrado el <strong>10%–20% de inicial</strong> más aprox. <strong>3.5%</strong> para gastos notariales, registrales y Alcabala.
              </span>
            </div>
          </div>

          {/* 3. ¿Qué pasa si...? sobre créditos e hipotecas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[var(--oro)]" />
                <span>3. El típico "¿Qué pasa si...?" en financiamiento</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Toca cada duda para verla
              </span>
            </div>

            <div className="space-y-2">
              {whatIfCases.map((item, idx) => {
                const isOpenItem = openCaseIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isOpenItem
                        ? 'bg-[var(--arena-clara)] border-[var(--azul)]/30 shadow-2xs'
                        : 'bg-white border-[var(--arena-borde)] hover:border-[var(--azul)]/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenCaseIndex(isOpenItem ? null : idx)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-bold text-[var(--azul)] leading-snug">
                        {item.question}
                      </span>
                      {isOpenItem ? (
                        <ChevronUp className="w-4 h-4 text-[var(--terracota)] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {isOpenItem && (
                      <div className="px-4 pb-3.5 pt-2 text-xs text-slate-600 leading-relaxed border-t border-[var(--arena-borde)] animate-in fade-in">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)] flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleGoToCalculator}
            className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-[var(--azul)] text-xs font-bold transition-colors cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Ir a la Calculadora Hipotecaria</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logActivity({
                  eventType: 'whatsapp_click',
                  summary: 'Clic en WhatsApp desde Guía de Financiamiento',
                  section: 'Servicios · Financiamiento',
                })
              }
              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Precalificar con Gonzalo</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--arena-suave)] hover:bg-[var(--arena)] text-[var(--azul)] text-xs font-bold transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
