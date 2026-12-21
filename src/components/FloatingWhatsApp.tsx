import React, { useState } from 'react';
import { MessageCircle, X, Phone, Copy, Check, ExternalLink } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';
import { AgentPortraitAvatar } from './AgentBrandLogo';

export const FloatingWhatsApp: React.FC = () => {
  const { logActivity } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('Hola Gonzalo, deseo recibir asesoría sobre una propiedad.');
  const [copied, setCopied] = useState(false);

  const getWhatsappUrl = (msg: string) => {
    return `https://api.whatsapp.com/send?phone=${siteData.agent.whatsappNumber}&text=${encodeURIComponent(msg)}`;
  };

  const handleCopyNumber = () => {
    navigator.clipboard.writeText(siteData.agent.phoneFormatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleOpenWhatsApp = (msg?: string, shouldOpenWindow = true) => {
    const textToSend = msg || customMessage;
    logActivity({
      eventType: 'whatsapp_click',
      summary: `Clic en WhatsApp flotante: "${textToSend.slice(0, 80)}"`,
      section: 'Botón flotante WhatsApp',
    });
    if (shouldOpenWindow) {
      const url = getWhatsappUrl(textToSend);
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <aside
      aria-label="Contacto directo por WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end pb-[env(safe-area-inset-bottom)]"
    >
      {/* Interactive Quick Chat Card */}
      {isOpen && (
        <div
          className="mb-3 w-[calc(100vw-2rem)] sm:w-96 max-h-[calc(100dvh-6.25rem)] overflow-y-auto overscroll-contain bg-white rounded-3xl shadow-2xl border border-[var(--arena-borde)] animate-in fade-in slide-in-from-bottom-5 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Card Header */}
          <div className="bg-[var(--azul)] p-4 text-white flex items-center justify-between sticky top-0 z-10 border-b border-[var(--oro)]/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <AgentPortraitAvatar
                  variant="avatar"
                  className="w-11 h-11 rounded-full text-sm border-2 border-[var(--oro)]/80"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-[var(--verde)] border-2 border-white rounded-full"></span>
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm leading-tight text-white truncate">{siteData.agent.name}</h4>
                <p className="text-[11px] text-[var(--arena)] font-medium truncate">Asesor Inmobiliario · En línea</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors shrink-0 cursor-pointer"
              aria-label="Cerrar ventana de WhatsApp"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Card Body */}
          <div className="p-4 bg-[var(--arena-clara)] space-y-3">
            {/* Agent Greeting Bubble */}
            <div className="bg-white p-3.5 rounded-2xl rounded-tl-xs border border-[var(--arena-borde)] shadow-2xs text-xs sm:text-sm text-[var(--texto-oscuro)] leading-relaxed">
              <p>
                ¡Hola! Soy <strong className="text-[var(--azul)]">Gonzalo Chocano</strong>, asesor inmobiliario. ¿En qué te puedo ayudar hoy?
              </p>
              <span className="text-[10px] text-slate-400 block text-right mt-1.5">Respuesta inmediata</span>
            </div>

            {/* Quick prefilled message choices */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-[var(--azul)] uppercase tracking-wider">
                Consultas rápidas:
              </p>
              <div className="flex flex-col gap-1.5">
                {[
                  'Deseo información sobre comprar una propiedad',
                  'Quiero vender mi inmueble con asesoría personalizada',
                  'Busco opciones de alquiler en Lima',
                ].map((txt) => (
                  <button
                    key={txt}
                    type="button"
                    onClick={() => {
                      setCustomMessage(txt);
                      handleOpenWhatsApp(txt);
                    }}
                    className="text-left text-xs bg-white hover:bg-[var(--arena-suave)] border border-[var(--arena-borde)] hover:border-[var(--terracota)]/50 p-2.5 rounded-xl text-[var(--texto-oscuro)] transition-colors flex items-center justify-between group cursor-pointer"
                  >
                    <span className="truncate">{txt}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[var(--oro)] group-hover:text-[var(--terracota)] shrink-0 ml-1.5" />
                  </button>
                ))}
              </div>
            </div>

            {/* Custom message input */}
            <div className="pt-1">
              <textarea
                rows={2}
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Escribe tu mensaje aquí..."
                className="w-full p-2.5 text-base sm:text-sm bg-white rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-1 focus:ring-[var(--azul)] outline-hidden resize-none placeholder:text-slate-400 text-[var(--texto-oscuro)]"
              />
            </div>

            {/* Primary Action: Direct WhatsApp Button */}
            <a
              href={getWhatsappUrl(customMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleOpenWhatsApp(customMessage, false)}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4 fill-white/20" />
              <span>Abrir chat de WhatsApp</span>
            </a>

            {/* Secondary direct alternatives (call or copy number) */}
            <div className="pt-2 border-t border-[var(--arena-borde)] flex items-center justify-between gap-2 text-xs text-[var(--texto-oscuro)]">
              <a
                href={`tel:${siteData.agent.phone}`}
                className="min-h-[36px] flex items-center gap-1.5 hover:text-[var(--terracota)] font-medium"
              >
                <Phone className="w-3.5 h-3.5 text-[var(--oro)] shrink-0" />
                <span>Llamar al {siteData.agent.phoneFormatted}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyNumber}
                className="min-h-[36px] px-2 flex items-center gap-1 hover:text-[var(--terracota)] font-medium cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--verde)]" />
                    <span className="text-[var(--verde)] font-bold">¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[var(--oro)]" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Floating Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
        }}
        aria-label="Contactar por WhatsApp a Gonzalo Chocano"
        className="group relative flex items-center gap-2 sm:gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 min-h-[44px] rounded-full bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-semibold text-xs sm:text-sm shadow-xl hover:shadow-2xl transition-all duration-300 active:scale-95 cursor-pointer border border-[var(--oro)]/30"
      >
        <span className="relative flex h-2.5 w-2.5 sm:h-3 sm:w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--arena-clara)] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 sm:h-3 sm:w-3 bg-[var(--arena-clara)]"></span>
        </span>
        <MessageCircle className="w-5 h-5 fill-white/20" />
        <span className="pr-0.5 sm:pr-1 font-bold">
          {isOpen ? 'Cerrar' : 'WhatsApp'}
        </span>
      </button>
    </aside>
  );
};
