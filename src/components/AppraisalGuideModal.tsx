import React, { useEffect } from 'react';
import {
  X,
  Calculator,
  FileText,
  Lightbulb,
  CheckCircle2,
  Scale,
  Compass,
  MessageCircle,
} from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface AppraisalGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppraisalGuideModal: React.FC<AppraisalGuideModalProps> = ({ isOpen, onClose }) => {
  const { logActivity } = useAuth();
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const requirements = [
    {
      title: 'Copia Literal de SUNARP (o CRI)',
      detail: 'Para verificar la titularidad, el área exacta del terreno, los linderos y si las construcciones están inscritas.',
    },
    {
      title: 'HR y PU (Autovalúo Municipal vigente)',
      detail: 'Muestra los metros cuadrados declarados ante la municipalidad, la antigüedad de la edificación y sus categorías constructivas.',
    },
    {
      title: 'Planos o Declaratoria de Fábrica (si los tienes)',
      detail: 'Útil especialmente si hiciste remodelaciones o ampliaciones para que puedan considerarse dentro del valor real.',
    },
    {
      title: 'Datos de estacionamiento, depósito y mantenimiento',
      detail: 'En departamentos u oficinas, saber si las cocheras tienen partida independiente y el costo de mantenimiento influye en el valor.',
    },
  ];

  const evaluationFactors = [
    'Comparables de cierre real en la misma zona (no solo precios publicados en portales).',
    'Estado de conservación, acabados, iluminación natural, vista y piso de ubicación.',
    'Entorno inmediato: parques, vías de acceso, nivel de ruido, seguridad y demanda actual.',
    'Saneamiento legal: propiedades sin observaciones ni ampliaciones sin declarar alcanzan mejor tasación.',
  ];

  const practicalTips = [
    {
      title: 'Separa el valor emocional del valor de mercado',
      text: 'El costo de lo que invertiste en remodelar no siempre se recupera al 100%, mientras que una buena ubicación o vista abierta pueden sumar mucho más valor.',
    },
    {
      title: 'No uses precios de portales como referencia única',
      text: 'Muchos anuncios publicados llevan meses sin venderse porque están sobrevaluados. Lo que define el precio es en cuánto se cerraron propiedades similares recientemente.',
    },
    {
      title: 'Distingue entre autovalúo, tasación bancaria y valor comercial',
      text: 'El valor del autovalúo municipal suele ser bastante menor al precio real. La tasación bancaria (para hipotecas) suele ser conservadora (10% a 15% debajo del mercado), mientras que el Análisis Comparativo de Mercado (ACM) marca el precio óptimo de salida.',
    },
    {
      title: 'Haz pequeñas mejoras antes de la inspección',
      text: 'Corregir filtraciones, pintar paredes marcadas, ordenar los espacios y abrir cortinas durante la visita técnica mejora la calificación del estado de conservación.',
    },
    {
      title: 'Revisa tus ampliaciones antes de tasar',
      text: 'Si ampliaste un ambiente o techaste una terraza sin regularizarla en SUNARP, un banco podría no computar esa área al 100% para un comprador con crédito hipotecario.',
    },
  ];

  const whatsappUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    'Hola Gonzalo, estuve revisando los requisitos y consejos de tasación en tu web y quisiera consultar por el valor real de mi propiedad.'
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
        aria-label="Requisitos y consejos para tasar tu propiedad"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0 border border-[var(--arena-borde)]">
              <Calculator className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                ¿Qué se necesita para una Tasación?
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Requisitos esenciales, criterios técnicos y consejos prácticos antes de poner precio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-full text-slate-400 hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Cerrar guía de tasación"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6">
          {/* 1. Documentos recomendados */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--oro)]" />
              <span>1. Documentos que conviene tener a la mano</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {requirements.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-1"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[var(--verde)] shrink-0 mt-0.5" />
                    <span className="text-xs font-bold text-[var(--azul)] leading-snug">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed pl-6">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Qué se toma en cuenta */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--oro)]" />
              <span>2. ¿Qué factores determinan el valor real?</span>
            </h3>
            <ul className="space-y-2">
              {evaluationFactors.map((factor, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                  <Scale className="w-3.5 h-3.5 text-[var(--azul)] shrink-0 mt-0.5" />
                  <span>{factor}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Consejos prácticos */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[var(--oro)]" />
              <span>3. Consejos clave antes de tasar tu inmueble</span>
            </h3>
            <div className="space-y-2.5">
              {practicalTips.map((tip, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[var(--oro-suave)] border border-[var(--oro)]/30"
                >
                  <span className="text-xs font-bold text-[var(--azul)] block mb-0.5">
                    {idx + 1}. {tip.title}
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">{tip.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 text-center sm:text-left">
            ¿Quieres orientarte sobre el valor estimado de tu inmueble en Lima o provincia?
          </p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logActivity({
                  eventType: 'whatsapp_click',
                  summary: 'Clic en WhatsApp desde Guía de Tasación',
                  section: 'Servicios · Tasación',
                })
              }
              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Consultar por WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[var(--arena-suave)] hover:bg-[var(--arena)] text-[var(--azul)] text-xs font-bold transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
