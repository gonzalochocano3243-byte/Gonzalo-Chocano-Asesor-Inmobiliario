import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Bed, Bath, Car, Layers, Maximize2, MapPin, MessageCircle, Map, Heart, Scale } from 'lucide-react';
import { Property, siteData, formatPricePerM2 } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

const PropertyDetailModal = lazy(() =>
  import('./PropertyDetailModal').then((m) => ({ default: m.PropertyDetailModal }))
);

interface PropertyCardImageCarouselProps {
  images: string[];
  title: string;
  staggerIndex: number;
}

const PropertyCardImageCarousel: React.FC<PropertyCardImageCarouselProps> = ({
  images,
  title,
  staggerIndex,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    if (images.length <= 1) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const delayMs = (staggerIndex % 3) * 800;

    const timeoutId = setTimeout(() => {
      intervalId = setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }, 4500);
    }, delayMs);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [images, staggerIndex]);

  return (
    <div className="w-full h-full relative group-hover:scale-105 transition-transform duration-500 ease-out">
      {images.map((src, idx) => (
        <img
          key={`${src}-${idx}`}
          src={src}
          alt={`${title} - Vista ${idx + 1}`}
          loading={staggerIndex < 3 && idx === 0 ? 'eager' : 'lazy'}
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </div>
  );
};

export const PropertiesSection: React.FC = () => {
  const {
    user,
    properties,
    profile,
    toggleFavorite,
    isFavorite,
    addToCompare,
    removeFromCompare,
    isComparing,
    logActivity,
  } = useAuth();

  const [activeFilter, setActiveFilter] = useState<'Todas' | 'Venta' | 'Alquiler'>('Todas');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const filteredProperties = properties.filter((prop) => {
    if (activeFilter === 'Todas') return true;
    return prop.operation === activeFilter;
  });

  const activeSelectedProperty = selectedProperty
    ? properties.find((p) => p.id === selectedProperty.id) || selectedProperty
    : null;

  const getWhatsAppPropertyUrl = (property: Property) => {
    if (property.whatsappMessage) {
      const customText = property.whatsappMessage.replace('{{price}}', property.price);
      return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(customText)}`;
    }
    const userName = profile?.displayName ? ` Soy ${profile.displayName}.` : '';
    const userPhone = profile?.phone ? ` Mi número es ${profile.phone}.` : '';
    const text = `Hola Gonzalo,${userName} estoy interesado en recibir información sobre la propiedad: "${property.title}" (${property.operation} en ${property.district}, precio: ${property.price}).${userPhone}`;
    return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  return (
    <section id="propiedades" className="py-14 sm:py-20 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-9 sm:mb-12 gap-5 sm:gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2">
              <span>Catálogo Destacado</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
              Propiedades en Lima y el Perú
            </h2>
            <p className="mt-2 text-[var(--texto-secundario)] text-sm sm:text-base max-w-xl">
              Haz clic en cualquiera de las propiedades para ver su galería fotográfica completa, detalles de equipamiento cercano y ubicación en el mapa interactivo.
            </p>
            <div className="w-12 h-0.5 bg-[var(--oro)] mt-4 rounded-full" aria-hidden="true" />
          </div>

          {/* Filter Tabs */}
          <div className="w-full sm:w-auto flex items-center gap-1.5 p-1.5 bg-white rounded-2xl border border-[var(--arena-borde)] shadow-2xs self-start md:self-auto">
            {(['Todas', 'Venta', 'Alquiler'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer ${
                  activeFilter === filter
                    ? filter === 'Alquiler'
                      ? 'bg-[var(--verde)] text-white shadow-xs'
                      : 'bg-[var(--azul)] text-white shadow-xs'
                    : 'text-[var(--texto-oscuro)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Properties Grid */}
        {filteredProperties.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[var(--arena-borde)] px-6 py-12 text-center shadow-xs">
            <p className="text-base font-bold text-[var(--azul)] mb-1.5">
              Aún no hay propiedades en {activeFilter.toLowerCase()} publicadas
            </p>
            <p className="text-sm text-[var(--texto-secundario)] max-w-md mx-auto">
              Escríbeme por WhatsApp si buscas un inmueble en {activeFilter.toLowerCase()} o si deseas publicar tu propiedad.
            </p>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
          {filteredProperties.map((property, propertyIdx) => {
            const hasFavorite = isFavorite(property.id);
            const inCompare = isComparing(property.id);
            const cardImages =
              property.gallery && property.gallery.length > 0 ? property.gallery : [property.image];

            return (
              <div
                key={property.id}
                onClick={() => setSelectedProperty(property)}
                className="group bg-white rounded-2xl border border-[var(--arena-borde)] overflow-hidden shadow-xs hover:shadow-xl hover:border-[var(--oro)]/70 transition-all duration-300 flex flex-col hover:-translate-y-1 cursor-pointer"
              >
                {/* Property Image Container */}
                <div className="relative aspect-[4/3] bg-[var(--arena-suave)] overflow-hidden">
                  <PropertyCardImageCarousel
                    images={cardImages}
                    title={property.title}
                    staggerIndex={propertyIdx}
                  />

                  {/* Operation, Type, Featured & Status Tags */}
                  <div className="absolute top-3 left-3 right-14 flex flex-wrap items-center gap-1.5 z-10">
                    <span
                      className={`px-3 py-1 text-xs font-bold rounded-lg uppercase tracking-wider shadow-xs ${
                        property.operation === 'Venta'
                          ? 'bg-[var(--azul)] text-white'
                          : 'bg-[var(--verde)] text-white'
                      }`}
                    >
                      {property.operation}
                    </span>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[var(--morado)]/90 text-white backdrop-blur-xs">
                      {property.propertySubtype || property.propertyType}
                    </span>
                    {property.featured && (
                      <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--oro)] text-white shadow-xs">
                        Destacada
                      </span>
                    )}
                    {(property.condition === 'Remodelado' || property.tags?.includes('Remodelado')) && (
                      <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--verde)] text-white shadow-xs">
                        Remodelado
                      </span>
                    )}
                    {property.status === 'reservada' && (
                      <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--terracota)] text-white uppercase tracking-wide shadow-xs">
                        Reservada
                      </span>
                    )}
                    {property.status === 'vendida' && (
                      <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-[var(--rojo)] text-white uppercase tracking-wide shadow-xs">
                        Vendida
                      </span>
                    )}
                  </div>

                  {/* Top Right Actions: Favorite Heart */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(property.id);
                      }}
                      className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full backdrop-blur-md transition-all active:scale-90 shadow-xs cursor-pointer ${
                        hasFavorite
                          ? 'bg-[var(--terracota)] text-white'
                          : 'bg-white text-[var(--azul)] hover:text-[var(--terracota)] hover:bg-white'
                      }`}
                      title={!user ? 'Regístrate para guardar en favoritos' : hasFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      aria-label="Guardar en favoritos"
                    >
                      <Heart className={`w-4 h-4 ${hasFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Price Tag Overlay on bottom left of image */}
                  <div className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] px-3 py-1.5 rounded-xl bg-[var(--azul)]/90 text-white backdrop-blur-sm shadow-md border border-[var(--oro)]/30">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm sm:text-base font-extrabold text-white tabular-nums leading-tight">
                        {property.price}
                      </span>
                      {property.negotiable && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[var(--verde)] text-white text-[10px] font-bold uppercase tracking-wide leading-none">
                          Negociable
                        </span>
                      )}
                    </div>
                    {property.showPricePerM2 && formatPricePerM2(property) && (
                      <span className="text-[11px] font-medium text-white/90 tabular-nums block leading-tight mt-0.5">
                        {formatPricePerM2(property)}
                      </span>
                    )}
                  </div>

                  {/* Hover darkening overlay (without icon) */}
                  <div className="absolute inset-0 bg-slate-950/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                </div>

                {/* Property Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--texto-secundario)] mb-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--oro)] shrink-0" />
                      <span className="truncate">{property.location}</span>
                    </div>

                    <h3 className="text-base font-bold text-[var(--azul)] group-hover:text-[var(--terracota)] transition-colors line-clamp-2 mb-3">
                      {property.title}
                    </h3>

                    {/* Specs */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 py-2.5 border-t border-b border-[var(--arena-borde)]/70 text-xs text-[var(--texto-secundario)] mb-3 tabular-nums">
                      {(property.bedrooms ?? 0) > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Bed className="w-4 h-4 text-[var(--oro)]" />
                          <span>
                            <strong className="text-[var(--azul)] font-semibold">{property.bedrooms}</strong>{' '}
                            {property.propertyType === 'Oficina' || property.propertyType === 'Local comercial'
                              ? 'amb.'
                              : 'dorms'}
                          </span>
                        </div>
                      )}

                      {(property.bathrooms ?? 0) > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Bath className="w-4 h-4 text-[var(--oro)]" />
                          <span>
                            <strong className="text-[var(--azul)] font-semibold">{property.bathrooms}</strong>{' '}
                            {property.bathrooms === 1 && !(property.halfBathrooms ?? 0) ? 'baño' : 'baños'}
                            {(property.halfBathrooms ?? 0) > 0
                              ? property.halfBathrooms === 1
                                ? ' + ½'
                                : ` + ${property.halfBathrooms} medios`
                              : ''}
                          </span>
                        </div>
                      )}

                      {property.landAreaM2 && property.builtAreaM2 ? (
                        <>
                          <div className="flex items-center gap-1.5">
                            <Maximize2 className="w-4 h-4 text-[var(--oro)]" />
                            <span>
                              <strong className="text-[var(--azul)] font-semibold">
                                {property.landAreaM2.toLocaleString('en-US')}
                              </strong>{' '}
                              m² terr.
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Layers className="w-4 h-4 text-[var(--oro)]" />
                            <span>
                              <strong className="text-[var(--azul)] font-semibold">
                                {property.builtAreaM2.toLocaleString('en-US')}
                              </strong>{' '}
                              {property.pricePerM2Basis === 'built' ? 'm² const.' : 'm² tech.'}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Maximize2 className="w-4 h-4 text-[var(--oro)]" />
                          <span>
                            <strong className="text-[var(--azul)] font-semibold">
                              {property.areaM2.toLocaleString('en-US')}
                            </strong>{' '}
                            m²
                            {(property.terraceAreaM2 ?? 0) > 0 && (
                              <>
                                {' '}
                                + <strong className="text-[var(--azul)] font-semibold">{property.terraceAreaM2}</strong> m² terr.
                              </>
                            )}
                          </span>
                        </div>
                      )}

                      {(property.parkingSpaces ?? 0) > 0 && (
                        <div className="flex items-center gap-1.5">
                          <Car className="w-4 h-4 text-[var(--oro)]" />
                          <span>
                            <strong className="text-[var(--azul)] font-semibold">{property.parkingSpaces}</strong>{' '}
                            {property.parkingSpaces === 1 ? 'cochera' : 'cocheras'}
                          </span>
                        </div>
                      )}
                    </div>

                    {!(property.bedrooms ?? 0) &&
                      !(property.bathrooms ?? 0) &&
                      property.tags &&
                      property.tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mb-3">
                          {property.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-md bg-[var(--arena-suave)] border border-[var(--arena-borde)] text-[11px] font-semibold text-[var(--azul)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                    {/* Short highlight snippet */}
                    <p className="text-xs text-[var(--texto-secundario)] line-clamp-2 mb-4">
                      {property.description}
                    </p>
                  </div>

                  {/* Actions: View Details + Compare + WhatsApp */}
                  <div className="flex items-center gap-2 pt-2 border-t border-[var(--arena-borde)]/60">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProperty(property);
                      }}
                      className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-[var(--azul)] hover:bg-[var(--azul)] hover:text-white hover:border-[var(--azul)] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Map className="w-3.5 h-3.5 shrink-0" />
                      <span>Ver detalles</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (inCompare) {
                          removeFromCompare(property.id);
                        } else {
                          addToCompare(property.id);
                        }
                      }}
                      className={`min-w-[42px] min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        inCompare
                          ? 'bg-[var(--azul)] border-[var(--azul)] text-white'
                          : 'border-[var(--arena-borde)] text-[var(--azul)] hover:bg-[var(--arena-clara)]'
                      }`}
                      title={!user ? 'Regístrate para comparar propiedades' : inCompare ? 'Quitar de comparador' : 'Agregar a comparador'}
                      aria-label={inCompare ? 'Quitar de comparador' : 'Agregar a comparador'}
                      aria-pressed={inCompare}
                    >
                      <Scale className="w-3.5 h-3.5 shrink-0" />
                    </button>

                    <a
                      href={getWhatsAppPropertyUrl(property)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        logActivity({
                          eventType: 'whatsapp_click',
                          summary: `Clic en WhatsApp desde catálogo en "${property.title}"`,
                          propertyId: property.id,
                          propertyTitle: property.title,
                          section: 'Catálogo de propiedades',
                        });
                      }}
                      aria-label="Consultar por WhatsApp"
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--rojo)] text-white hover:bg-[var(--rojo-hover)] text-xs font-bold transition-colors shrink-0 whitespace-nowrap shadow-xs active:scale-95"
                      title="Consultar por WhatsApp"
                    >
                      <MessageCircle className="w-4 h-4 text-white shrink-0" />
                      <span>Consultar</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Property Detail Modal (lazy loaded on selection) */}
      <Suspense fallback={null}>
        {activeSelectedProperty && (
          <PropertyDetailModal
            property={activeSelectedProperty}
            onClose={() => setSelectedProperty(null)}
            onSelectProperty={(target) => setSelectedProperty(target)}
          />
        )}
      </Suspense>
    </section>
  );
};
