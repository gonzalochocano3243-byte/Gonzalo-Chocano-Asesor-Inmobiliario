import React, { useState, useEffect } from 'react';
import {
  X,
  FileCheck,
  ShieldAlert,
  Lightbulb,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  MessageCircle,
  Scale,
} from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface LegalAdvisoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LegalAdvisoryModal: React.FC<LegalAdvisoryModalProps> = ({ isOpen, onClose }) => {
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

  const legalTips = [
    {
      title: 'Nunca entregues dinero sin ver la Partida Registral actualizada',
      detail:
        'Pide una Copia Literal o CRI en SUNARP con menos de 30 días. Ahí confirmas quién es el dueño real y si existen embargos, demandas o bloqueos registrales.',
    },
    {
      title: 'Verifica la firma de ambos cónyuges o copropietarios',
      detail:
        'Si el inmueble es bien social (comprado durante el matrimonio) o pertenece a varios hermanos, deben firmar todos los titulares; si falta uno, la venta puede ser nula.',
    },
    {
      title: 'Revisa los tributos municipales y rentas antes de notaría',
      detail:
        'El vendedor debe tener el Impuesto Predial pagado de todo el año en curso y presentar su HR/PU, además de verificar si corresponde pagar Impuesto a la Renta (5% sobre la ganancia).',
    },
    {
      title: 'Utiliza siempre medios de pago bancarizados',
      detail:
        'Por ley de bancarización y seguridad notarial, toda entrega de arras, cuota inicial o saldo debe hacerse mediante transferencia o cheque de gerencia no negociable a nombre del titular.',
    },
  ];

  const whatIfCases = [
    {
      question: '¿Qué pasa si la propiedad aún tiene una hipoteca vigente con un banco?',
      answer:
        'Se puede vender sin problema. Se solicita al banco acreedor una carta de saldo deudor y se firma en notaría una compraventa con levantamiento simultáneo de hipoteca: con el cheque de gerencia del comprador (o el banco comprador) se cancela primero la deuda y el saldo restante pasa al vendedor.',
    },
    {
      question: '¿Qué pasa si firmo arras y luego una de las partes se arrepiente?',
      answer:
        'Según el Código Civil peruano, en las arras de retractación o confirmatorias con penalidad, si quien incumple es el comprador pierde el monto entregado; si quien se retracta es el vendedor, debe devolver el doble de las arras recibidas (salvo que exista una cláusula condicional, como la no aprobación del crédito hipotecario).',
    },
    {
      question: '¿Qué pasa si el propietario falleció y sus herederos quieren vender o alquilar?',
      answer:
        'No se puede transferir ni firmar escritura pública solo con el certificado de defunción. Primero debe tramitarse la Sucesión Intestada (o inscripción de testamento) ante notario o juez e inscribirla en SUNARP para que los herederos figuren formalmente como nuevos propietarios.',
    },
    {
      question: '¿Qué pasa si uno de los dueños vive en el extranjero o no puede ir a notaría?',
      answer:
        'Debe otorgar un Poder Especial por Escritura Pública ante el Consulado del Perú en el país donde reside (o apostillado si es ante notario extranjero) e inscribirlo obligatoriamente en el Registro de Mandatos y Poderes de SUNARP con facultad expresa para vender, cobrar y firmar.',
    },
    {
      question: '¿Qué pasa si el inmueble tiene ampliaciones o pisos construidos sin declarar?',
      answer:
        'Si la venta es al contado, comprador y vendedor pueden acordar la compra tal cual está; sin embargo, si el comprador adquiere con crédito hipotecario, el banco exigirá que la Declaratoria de Fábrica esté regularizada en SUNARP (por ejemplo mediante Ley 27157) para aprobar la tasación completa.',
    },
    {
      question: '¿Qué pasa si vendo mi inmueble: siempre tengo que pagar Impuesto a la Renta (5%)?',
      answer:
        'No siempre. Estás exonerado si el inmueble es tu única propiedad y califica como casa habitación (al menos 2 años de propiedad y no usado exclusivamente como negocio), o si lo adquiriste antes del 1 de enero de 2004. En los demás casos se paga el 5% únicamente sobre la ganancia real ajustada.',
    },
    {
      question: '¿Qué pasa si compro un departamento en preventa o en planos?',
      answer:
        'Debes verificar que el terreno esté inscrito a nombre de la constructora, revisar si cuenta con licencia de edificación, banco promotor que respalde el proyecto y el historial de entregas anteriores de la inmobiliaria antes de depositar la separación.',
    },
  ];

  const whatsappUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    'Hola Gonzalo, estuve leyendo la guía legal y los casos "¿Qué pasa si...?" en tu web y quisiera hacerte una consulta sobre los documentos de mi operación.'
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
        aria-label="Asesoría legal y documentos inmobiliarios"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0 border border-[var(--arena-borde)]">
              <FileCheck className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                Asesoría Legal y Documentos
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Consejos jurídicos esenciales y respuestas claras a casos frecuentes (SUNARP y Notaría)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-full text-slate-400 hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Cerrar asesoría legal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6">
          {/* 1. Consejos Legales Imprescindibles */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-[var(--oro)]" />
              <span>1. Consejos legales clave antes de firmar o transferir</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {legalTips.map((tip, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-1"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[var(--verde)] shrink-0 mt-0.5" />
                    <span className="text-xs font-bold text-[var(--azul)] leading-snug">
                      {tip.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed pl-6">
                    {tip.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Escenarios: ¿Qué pasa si...? */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[var(--oro)]" />
                <span>2. El típico "¿Qué pasa si...?" legal</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-medium">
                Toca cada caso para ver la solución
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

          {/* 3. Recordatorio sobre Alcabala y Notaría */}
          <div className="p-4 rounded-2xl bg-[var(--oro-suave)] border border-[var(--oro)]/35 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[var(--oro)] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 leading-relaxed space-y-1">
              <strong className="text-[var(--azul)] block">
                ¿Quién asume cada gasto en una compraventa en Perú?
              </strong>
              <p>
                Por costumbre comercial, el <strong>vendedor</strong> asume el Impuesto a la Renta (si aplica) y el saneamiento de sus tributos municipales (HR/PU y predial del año), mientras que el <strong>comprador</strong> asume el Impuesto de Alcabala (3% sobre el exceso de 10 UIT), los gastos notariales de escritura pública y la inscripción en SUNARP.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <Scale className="w-3.5 h-3.5 text-[var(--oro)] shrink-0" />
            <span>¿Tu propiedad tiene un caso especial (sucesión, hipoteca o poder)?</span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logActivity({
                  eventType: 'whatsapp_click',
                  summary: 'Clic en WhatsApp desde Asesoría Legal y Documentos',
                  section: 'Servicios · Asesoría Legal',
                })
              }
              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Consultar mi caso</span>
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
