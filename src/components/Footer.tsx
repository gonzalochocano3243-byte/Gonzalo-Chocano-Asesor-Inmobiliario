import React from 'react';
import { ArrowUp, Instagram, Mail, MessageCircle } from 'lucide-react';
import { siteData } from '../data/siteData';
import { AgentBrandLogo } from './AgentBrandLogo';
import { useAuth } from '../context/AuthContext';

export const Footer: React.FC = () => {
  const { logActivity } = useAuth();
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navLinks = [
    { name: 'Inicio', href: '#inicio' },
    { name: 'Propiedades', href: '#propiedades' },
    { name: 'Servicios', href: '#servicios' },
    { name: 'Sobre mí', href: '#sobre-mi' },
    { name: 'Consejos', href: '#consejos' },
    { name: 'Preguntas frecuentes', href: '#preguntas-frecuentes' },
    { name: 'Contacto', href: '#contacto' },
  ];

  return (
    <footer className="bg-[var(--azul)] text-white pt-12 pb-16 sm:pt-16 sm:pb-12 border-t border-[var(--oro)]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/15">
          {/* Brand Col */}
          <div className="lg:col-span-5 space-y-4">
            <AgentBrandLogo agentName={siteData.agent.name} variant="white" />

            <p className="text-[var(--arena)] text-sm max-w-sm leading-relaxed">
              Asesor inmobiliario en Lima y todo el Perú. Acompañamiento directo en compra, venta y alquiler con seguridad y claridad.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <a
                href={siteData.agent.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-11 h-11 rounded-xl bg-white/10 hover:bg-[var(--rojo)] text-[var(--arena-clara)] hover:text-white flex items-center justify-center transition-colors border border-white/10"
                aria-label="Instagram de Gonzalo Chocano"
              >
                <Instagram className="w-4 h-4" />
              </a>

              <a
                href={`mailto:${siteData.agent.email}`}
                className="w-11 h-11 rounded-xl bg-white/10 hover:bg-[var(--rojo)] text-[var(--arena-clara)] hover:text-white flex items-center justify-center transition-colors border border-white/10"
                aria-label="Correo de Gonzalo Chocano"
              >
                <Mail className="w-4 h-4" />
              </a>

              <a
                href={`https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
                  'Hola Gonzalo, deseo contactarte desde tu sitio web.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logActivity({
                    eventType: 'whatsapp_click',
                    summary: 'Clic en icono WhatsApp del Pie de página',
                    section: 'Footer · Icono',
                  })
                }
                className="w-11 h-11 rounded-xl bg-white/10 hover:bg-[var(--rojo)] text-[var(--arena-clara)] hover:text-white flex items-center justify-center transition-colors border border-white/10"
                aria-label="WhatsApp de Gonzalo Chocano"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-4">
            <h4 className="text-sm font-bold text-[var(--arena)] uppercase tracking-wider mb-3 sm:mb-4">
              Navegación
            </h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-white">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="hover:text-[var(--arena)] transition-colors py-1.5 inline-block"
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          {/* Contact Direct */}
          <div className="lg:col-span-3 space-y-2">
            <h4 className="text-sm font-bold text-[var(--arena)] uppercase tracking-wider mb-4">
              Contacto
            </h4>
            <p className="text-sm text-white">
              <strong className="text-white">WhatsApp:</strong>{' '}
              <a
                href={`https://wa.me/${siteData.agent.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logActivity({
                    eventType: 'whatsapp_click',
                    summary: 'Clic en enlace WhatsApp del Pie de página',
                    section: 'Footer · Contacto',
                  })
                }
                className="hover:text-[var(--arena)] transition-colors"
              >
                {siteData.agent.phoneFormatted}
              </a>
            </p>
            <p className="text-sm text-white break-all">
              <strong className="text-white">Email:</strong>{' '}
              <a href={`mailto:${siteData.agent.email}`} className="hover:text-[var(--arena)] transition-colors">
                {siteData.agent.email}
              </a>
            </p>
            <p className="text-sm text-white">
              <strong className="text-white">Instagram:</strong>{' '}
              <a
                href={siteData.agent.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--arena)] transition-colors"
              >
                {siteData.agent.instagram}
              </a>
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[var(--arena)]/85 gap-4 text-center sm:text-left">
          <p>© 2026 Gonzalo Chocano · Asesor inmobiliario.</p>

          <button
            type="button"
            onClick={scrollToTop}
            className="min-h-[40px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-white hover:text-[var(--arena)] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span>Volver arriba</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
};
