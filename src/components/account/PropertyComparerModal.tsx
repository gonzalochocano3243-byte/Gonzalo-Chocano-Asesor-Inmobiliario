import React from 'react';
import { X, Scale, Trash2, MessageCircle, ExternalLink, Bed, Bath, Maximize2, DollarSign } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { siteData } from '../../data/siteData';

interface PropertyComparerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProperty: (propertyId: string) => void;
}

export const PropertyComparerModal: React.FC<PropertyComparerModalProps> = ({
  isOpen,
  onClose,
  onSelectProperty,
}) => {
  const { user, openAuthModal, compareList, removeFromCompare, clearCompare, properties, profile, logActivity } = useAuth();

  if (!isOpen) return null;

  const comparedProperties = compareList
    .map((id) => properties.find((p) => p.id === id))
    .filter(Boolean) as (typeof properties[0])[];

  const calculatePricePerM2 = (priceStr: string, areaM2: number) => {
    if (!areaM2) return '-';
    const num = parseInt(priceStr.replace(/[^0-9]/g, ''), 10);
    if (!num) return '-';
    const isUSD = priceStr.includes('US$') || priceStr.includes('$');
    const currency = isUSD ? 'US$' : 'S/';
    const perM2 = Math.round(num / areaM2);
    return `${currency} ${perM2.toLocaleString('en-US')} / m²`;
  };

  const getWhatsAppPropertyUrl = (prop: typeof properties[0]) => {
    const userName = profile?.displayName ? ` Soy ${profile.displayName}.` : '';
    const text = `Hola Gonzalo!${userName} Me interesa comparar y recibir más detalles de: "${prop.title}" (${prop.price}) en ${prop.district}.`;
    return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[90dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight">
                Comparador de Propiedades
              </h3>
              <p className="text-xs text-[var(--texto-secundario)]">
                {user
                  ? `${comparedProperties.length} de 3 seleccionadas para comparar`
                  : 'Disponible para usuarios registrados'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && comparedProperties.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-semibold text-[var(--texto-secundario)] hover:text-[var(--terracota)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--terracota-suave)] transition-colors"
              >
                Limpiar todo
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center"
              aria-label="Cerrar comparador"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain">
          {!user ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center">
                <Scale className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-[var(--azul)]">Regístrate para comparar propiedades</h4>
              <p className="text-xs text-[var(--texto-secundario)] max-w-sm mx-auto">
                Crea tu cuenta gratis o inicia sesión para comparar precios, m², dormitorios y características de hasta 3 inmuebles lado a lado.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuthModal('register', 'Regístrate o inicia sesión para comparar propiedades lado a lado.');
                }}
                className="px-5 py-2.5 rounded-xl font-semibold text-xs text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors"
              >
                Registrarme / Iniciar sesión
              </button>
            </div>
          ) : comparedProperties.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[var(--arena-suave)] text-[var(--azul)] flex items-center justify-center">
                <Scale className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-[var(--azul)]">No has seleccionado propiedades para comparar</h4>
              <p className="text-xs text-[var(--texto-secundario)] max-w-sm mx-auto">
                En cualquier tarjeta de inmueble presiona el botón "Comparar" para agregarlo aquí y evaluar hasta 3 opciones lado a lado.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const elem = document.querySelector('#propiedades');
                  if (elem) elem.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-5 py-2.5 rounded-xl font-semibold text-xs text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors"
              >
                Ir a las propiedades
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto pb-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 min-w-[540px] md:min-w-0">
                {comparedProperties.map((prop) => (
                  <div
                    key={prop.id}
                    className="rounded-2xl border border-[var(--arena-borde)] bg-white p-4 flex flex-col justify-between shadow-xs"
                  >
                    <div>
                      {/* Image & Header */}
                      <div className="relative h-40 rounded-xl overflow-hidden mb-3 group cursor-pointer">
                        <img
                          src={prop.image}
                          alt={prop.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <button
                          type="button"
                          onClick={() => removeFromCompare(prop.id)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/60 hover:bg-[var(--terracota)] text-white transition-colors"
                          title="Quitar del comparador"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-white text-[10px] font-bold ${
                            prop.operation === 'Alquiler' ? 'bg-[var(--verde)]' : 'bg-[var(--azul)]'
                          }`}
                        >
                          {prop.operation}
                        </span>
                      </div>

                      <h4
                        onClick={() => {
                          onClose();
                          onSelectProperty(prop.id);
                        }}
                        className="font-bold text-sm text-[var(--azul)] hover:text-[var(--terracota)] cursor-pointer line-clamp-2 leading-tight transition-colors"
                      >
                        {prop.title}
                      </h4>
                      <p className="text-xs text-[var(--texto-secundario)] mt-0.5">{prop.district}</p>

                      <div className="text-lg font-extrabold text-[var(--azul)] mt-2 mb-4">
                        {prop.price}
                      </div>

                      {/* Comparison rows */}
                      <div className="space-y-2 text-xs border-t border-[var(--arena-borde)] pt-3">
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Precio / m²</span>
                          <span className="font-semibold text-[var(--azul)]">
                            {calculatePricePerM2(
                              prop.price,
                              prop.pricePerM2Basis === 'built' && prop.builtAreaM2 ? prop.builtAreaM2 : prop.areaM2
                            )}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Tipo de inmueble</span>
                          <span className="font-semibold text-[var(--azul)]">{prop.propertyType}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Área</span>
                          <span className="font-semibold text-[var(--azul)] text-right">
                            {prop.landAreaM2 && prop.builtAreaM2
                              ? `${prop.landAreaM2.toLocaleString('en-US')} m² terr. / ${prop.builtAreaM2.toLocaleString('en-US')} m² ${
                                  prop.pricePerM2Basis === 'built' ? 'const.' : 'tech.'
                                }`
                              : (prop.terraceAreaM2 ?? 0) > 0
                              ? `${prop.areaM2.toLocaleString('en-US')} m² + ${prop.terraceAreaM2} m² terr.`
                              : `${prop.areaM2.toLocaleString('en-US')} m²`}
                          </span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Dormitorios</span>
                          <span className="font-semibold text-[var(--azul)]">{prop.bedrooms ?? '-'}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Baños</span>
                          <span className="font-semibold text-[var(--azul)]">{prop.bathrooms ?? '-'}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-[var(--arena-suave)]">
                          <span className="text-[var(--texto-secundario)]">Mantenimiento</span>
                          <span className="font-semibold text-[var(--azul)]">
                            {prop.maintenanceEstimated ?? 'Por confirmar'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--arena-borde)] space-y-2">
                      <a
                        href={getWhatsAppPropertyUrl(prop)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          logActivity({
                            eventType: 'whatsapp_click',
                            summary: `Clic en WhatsApp desde Comparador en "${prop.title}"`,
                            propertyId: prop.id,
                            propertyTitle: prop.title,
                            section: 'Comparador de propiedades',
                          })
                        }
                        className="w-full py-2 px-3 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Consultar</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
