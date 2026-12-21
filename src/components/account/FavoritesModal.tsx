import React from 'react';
import { X, Heart, Bell, Trash2, MessageCircle, ExternalLink, Bed, Bath, Maximize2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { siteData } from '../../data/siteData';

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProperty: (propertyId: string) => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  onSelectProperty,
}) => {
  const { profile, favorites, toggleFavorite, togglePriceAlert, properties, logActivity } = useAuth();

  if (!isOpen) return null;

  const favoriteEntries = Object.entries(favorites);
  const favoriteProperties = favoriteEntries
    .map(([propId, favItem]) => {
      const prop = properties.find((p) => p.id === propId);
      return prop ? { ...prop, favItem } : null;
    })
    .filter(Boolean) as (typeof properties[0] & { favItem: typeof favorites[string] })[];

  const getWhatsAppPropertyUrl = (prop: typeof properties[0]) => {
    const userName = profile?.displayName ? ` Soy ${profile.displayName}.` : '';
    const userPhone = profile?.phone ? ` Mi WhatsApp es ${profile.phone}.` : '';
    const text = `Hola Gonzalo!${userName} Estoy interesado en consultar por la propiedad favorita: "${prop.title}" (${prop.operation} en ${prop.district}, precio: ${prop.price}).${userPhone}`;
    return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[88dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--terracota-suave)] text-[var(--terracota)] flex items-center justify-center">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight">Mis Favoritos</h3>
              <p className="text-xs text-[var(--texto-secundario)]">
                {favoriteProperties.length} {favoriteProperties.length === 1 ? 'propiedad guardada' : 'propiedades guardadas'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center"
            aria-label="Cerrar favoritos"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-4">
          {favoriteProperties.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-[var(--arena-suave)] text-[var(--azul)] flex items-center justify-center">
                <Heart className="w-7 h-7" />
              </div>
              <h4 className="text-base font-bold text-[var(--azul)]">Aún no tienes propiedades favoritas</h4>
              <p className="text-xs text-[var(--texto-secundario)] max-w-sm mx-auto">
                Explora el catálogo y presiona el icono de corazón en los inmuebles que te interesen para guardarlos y recibir alertas de precio.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  const elem = document.querySelector('#propiedades');
                  if (elem) elem.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-xs text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors"
              >
                Explorar propiedades
              </button>
            </div>
          ) : (
            favoriteProperties.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl border border-[var(--arena-borde)] hover:border-[var(--arena)] transition-all bg-white shadow-xs"
              >
                {/* Thumbnail */}
                <div
                  onClick={() => {
                    onClose();
                    onSelectProperty(prop.id);
                  }}
                  className="w-full sm:w-36 h-28 sm:h-auto rounded-xl overflow-hidden shrink-0 relative cursor-pointer group"
                >
                  <img
                    src={prop.image}
                    alt={prop.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-md text-white ${
                      prop.operation === 'Alquiler' ? 'bg-[var(--verde)]' : 'bg-[var(--azul)]'
                    }`}
                  >
                    {prop.operation}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        onClick={() => {
                          onClose();
                          onSelectProperty(prop.id);
                        }}
                        className="font-bold text-[var(--azul)] text-sm hover:text-[var(--terracota)] cursor-pointer line-clamp-1 transition-colors"
                      >
                        {prop.title}
                      </h4>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(prop.id)}
                        className="text-slate-400 hover:text-[var(--terracota)] p-1 rounded-md transition-colors"
                        title="Quitar de favoritos"
                        aria-label="Quitar de favoritos"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[var(--texto-secundario)] mb-1">{prop.location}</p>
                    <div className="text-base font-extrabold text-[var(--azul)]">{prop.price}</div>

                    {/* Specs snippet */}
                    <div className="flex items-center gap-3 text-xs text-[var(--texto-secundario)] mt-2">
                      {prop.bedrooms && (
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-[var(--oro)]" />
                          {prop.bedrooms} dorm.
                        </span>
                      )}
                      {prop.bathrooms && (
                        <span className="flex items-center gap-1">
                          <Bath className="w-3.5 h-3.5 text-[var(--oro)]" />
                          {prop.bathrooms} bñ.
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Maximize2 className="w-3.5 h-3.5 text-[var(--oro)]" />
                        {prop.areaM2} m²
                      </span>
                    </div>
                  </div>

                  {/* Price alert toggle & WhatsApp CTA */}
                  <div className="mt-3 pt-3 border-t border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={prop.favItem?.priceAlert ?? true}
                        onChange={(e) => togglePriceAlert(prop.id, e.target.checked)}
                        className="w-4 h-4 accent-[var(--azul)] rounded border-[var(--arena-borde)] focus:ring-[var(--azul)]"
                      />
                      <span className="text-xs font-medium text-[var(--texto-oscuro)] flex items-center gap-1">
                        <Bell className="w-3.5 h-3.5 text-[var(--oro)]" />
                        Avisarme si cambia el precio
                      </span>
                    </label>

                    <a
                      href={getWhatsAppPropertyUrl(prop)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        logActivity({
                          eventType: 'whatsapp_click',
                          summary: `Clic en WhatsApp desde Mis Favoritos en "${prop.title}"`,
                          propertyId: prop.id,
                          propertyTitle: prop.title,
                          section: 'Mis favoritos',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] transition-colors shadow-xs ml-auto"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Consultar por WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
