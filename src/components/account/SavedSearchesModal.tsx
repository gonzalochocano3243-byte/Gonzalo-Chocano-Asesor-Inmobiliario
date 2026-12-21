import React from 'react';
import { X, Search, Trash2, ArrowRight, Filter } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SavedSearchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplySearch?: (criteria: { district?: string; operation?: string }) => void;
}

export const SavedSearchesModal: React.FC<SavedSearchesModalProps> = ({
  isOpen,
  onClose,
  onApplySearch,
}) => {
  const { savedSearches, removeSavedSearch, properties } = useAuth();

  if (!isOpen) return null;

  const countMatches = (search: typeof savedSearches[0]) => {
    return properties.filter((p) => {
      if (search.operation && search.operation !== 'Todas' && p.operation !== search.operation) {
        return false;
      }
      if (search.district && search.district !== 'Todos los distritos' && !p.location.toLowerCase().includes(search.district.toLowerCase()) && !p.district.toLowerCase().includes(search.district.toLowerCase())) {
        return false;
      }
      return true;
    }).length;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[88dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--azul)] leading-tight">Mis Búsquedas Guardadas</h3>
              <p className="text-xs text-[var(--texto-secundario)]">
                {savedSearches.length} {savedSearches.length === 1 ? 'búsqueda activa' : 'búsquedas activas'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center"
            aria-label="Cerrar búsquedas guardadas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-3">
          {savedSearches.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-[var(--arena-suave)] text-[var(--azul)] flex items-center justify-center">
                <Search className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-[var(--azul)]">No tienes búsquedas guardadas</h4>
              <p className="text-xs text-[var(--texto-secundario)] max-w-xs mx-auto">
                Usa el botón "Búsqueda a medida" o la tarjeta Compra para guardar tus criterios de búsqueda y recibir avisos de nuevos ingresos.
              </p>
            </div>
          ) : (
            savedSearches.map((search) => {
              const matches = countMatches(search);
              return (
                <div
                  key={search.id}
                  className="p-4 rounded-2xl border border-[var(--arena-borde)] hover:border-[var(--arena)] bg-white transition-all shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[var(--azul)]">{search.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--texto-secundario)] mt-1">
                        {search.operation && (
                          <span className="font-semibold text-[var(--azul)]">{search.operation}</span>
                        )}
                        {search.district && (
                          <>
                            <span>·</span>
                            <span>{search.district}</span>
                          </>
                        )}
                        {search.bedrooms && (
                          <>
                            <span>·</span>
                            <span>{search.bedrooms}+ dorm.</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeSavedSearch(search.id)}
                      className="text-slate-400 hover:text-[var(--terracota)] p-1 rounded-md transition-colors"
                      title="Eliminar búsqueda"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 pt-3 border-t border-[var(--arena-borde)] flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--verde)] bg-[var(--verde-suave)] px-2.5 py-1 rounded-lg">
                      {matches} {matches === 1 ? 'inmueble coincide' : 'inmuebles coinciden'}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        if (onApplySearch) {
                          onApplySearch({ district: search.district, operation: search.operation });
                        }
                        const elem = document.querySelector('#propiedades');
                        if (elem) elem.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--terracota)] hover:text-[var(--terracota-hover)] hover:underline"
                    >
                      <span>Ver resultados</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
