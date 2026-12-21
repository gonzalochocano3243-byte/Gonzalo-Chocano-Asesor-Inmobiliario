import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[88dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-2 text-[var(--azul)] min-w-0">
            <ShieldCheck className="w-5 h-5 text-[var(--oro)] shrink-0" />
            <h3 id="privacy-title" className="text-base font-bold text-[var(--azul)] truncate">
              Política de Privacidad y Tratamiento de Datos
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0"
            aria-label="Cerrar modal de privacidad"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-4 text-xs sm:text-sm text-[var(--texto-secundario)] leading-relaxed">
          <div className="p-3 bg-[var(--arena-clara)] rounded-xl border border-[var(--arena-borde)] text-[var(--azul)] text-xs font-medium">
            Conforme a la <strong>Ley N° 29733 (Ley de Protección de Datos Personales del Perú)</strong> y su Reglamento (D.S. 003-2013-JUS).
          </div>

          <div>
            <h4 className="font-bold text-[var(--azul)] mb-1">1. Responsable del Tratamiento</h4>
            <p>
              El responsable del banco de datos personales es <strong>Gonzalo Chocano</strong>, Asesor Inmobiliario independiente, con correo de contacto{' '}
              <span className="font-semibold text-[var(--texto-oscuro)]">gonzalochocano3243@gmail.com</span> y teléfono{' '}
              <span className="font-semibold text-[var(--texto-oscuro)]">+51 950 738 980</span>.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[var(--azul)] mb-1">2. Finalidad del Tratamiento y Registro de Actividad</h4>
            <p>
              Los datos personales recabados (nombre, correo electrónico, teléfono/WhatsApp) y el historial de actividad de su cuenta registrada en la plataforma (propiedades vistas, tiempo de visualización, favoritos, alertas de precio, búsquedas inmobiliarias, uso de herramientas y opiniones enviadas) serán utilizados exclusivamente para:
            </p>
            <ul className="list-disc pl-5 mt-1.5 space-y-1">
              <li>Creación y administración segura de su cuenta de usuario en la plataforma.</li>
              <li>Gestión de inmuebles favoritos, alertas de variación de precios y moderación de opiniones.</li>
              <li>Mejorar la precisión de nuestras recomendaciones inmobiliarias según sus intereses reales.</li>
              <li>Contacto directo y atención personalizada para compras, ventas y alquileres.</li>
              <li>Envío de avisos y alertas internas cuando existan propiedades acordes a sus búsquedas guardadas.</li>
            </ul>
            <p className="mt-2 text-slate-500">
              No registramos actividad de navegación ni historial comercial de visitantes que navegan sin una cuenta iniciada.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[var(--azul)] mb-1">3. Confidencialidad y Seguridad</h4>
            <p>
              Sus datos y su registro de actividad son estrictamente confidenciales: ningún otro cliente o visitante puede acceder a su historial ni a sus datos de contacto. La información no será transferida, vendida ni compartida con terceros ajenos a la operación inmobiliaria solicitada.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[var(--azul)] mb-1">4. Ejercicio de Derechos ARCO</h4>
            <p>
              Usted puede ejercer en cualquier momento sus derechos de <strong>Acceso, Rectificación, Cancelación y Oposición (ARCO)</strong> o solicitar la eliminación total de su cuenta, historial de actividad y datos directamente desde el menú "Mi perfil" o remitiendo un correo a <strong>gonzalochocano3243@gmail.com</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--arena-borde)] bg-[var(--arena-clara)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-sm font-semibold text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors shadow-xs"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
