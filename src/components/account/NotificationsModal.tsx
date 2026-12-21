import React, { useState } from 'react';
import { X, Bell, Check, Trash2, Tag, Sparkles, CheckCheck, Settings, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProperty?: (propertyId: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  onSelectProperty,
}) => {
  const {
    profile,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    updateNotificationPreferences,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'list' | 'preferences'>('list');

  // Preferences
  const [priceChanges, setPriceChanges] = useState(
    profile?.notificationPreferences?.priceChanges ?? true
  );
  const [newProperties, setNewProperties] = useState(
    profile?.notificationPreferences?.newProperties ?? true
  );
  const [news, setNews] = useState(profile?.notificationPreferences?.news ?? true);
  const [prefsSaved, setPrefsSaved] = useState(false);

  if (!isOpen) return null;

  const handleSavePreferences = async () => {
    await updateNotificationPreferences({
      priceChanges,
      newProperties,
      news,
    });
    setPrefsSaved(true);
    setTimeout(() => setPrefsSaved(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[88dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center">
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[var(--terracota)] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--azul)] leading-tight">Centro de Notificaciones</h3>
              <p className="text-xs text-[var(--texto-secundario)]">
                {unreadNotificationsCount} {unreadNotificationsCount === 1 ? 'aviso no leído' : 'avisos no leídos'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'list' ? 'preferences' : 'list')}
              className={`min-h-[38px] p-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === 'preferences'
                  ? 'bg-[var(--azul-claro)] text-[var(--azul)]'
                  : 'text-[var(--texto-secundario)] hover:bg-[var(--arena-suave)]'
              }`}
              title="Preferencias de notificación"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">{activeTab === 'list' ? 'Preferencias' : 'Ver avisos'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center"
              aria-label="Cerrar notificaciones"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: Notifications List */}
        {activeTab === 'list' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {notifications.length > 0 && (
              <div className="px-5 sm:px-6 py-2 bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] flex justify-between items-center text-xs shrink-0">
                <span className="text-[var(--texto-secundario)]">{notifications.length} avisos en total</span>
                {unreadNotificationsCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsAsRead}
                    className="text-[var(--terracota)] hover:text-[var(--terracota-hover)] font-semibold hover:underline flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Marcar todos como leídos</span>
                  </button>
                )}
              </div>
            )}

            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-3 flex-1">
              {notifications.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[var(--arena-suave)] text-[var(--azul)] flex items-center justify-center">
                    <Bell className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-[var(--azul)]">No tienes notificaciones pendientes</h4>
                  <p className="text-xs text-[var(--texto-secundario)] max-w-xs mx-auto">
                    Cuando una de tus propiedades favoritas cambie de precio o se publiquen inmuebles nuevos, te avisaremos aquí.
                  </p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.read) markNotificationAsRead(notif.id);
                      if (notif.propertyId && onSelectProperty) {
                        onClose();
                        onSelectProperty(notif.propertyId);
                      }
                    }}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer relative group ${
                      notif.read
                        ? 'bg-white border-[var(--arena-borde)] text-[var(--texto-secundario)]'
                        : 'bg-[var(--arena-clara)] border-[var(--arena)] text-[var(--azul)] shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${
                            notif.type === 'price_change'
                              ? 'bg-[var(--azul)] text-[var(--oro)]'
                              : notif.type === 'welcome'
                              ? 'bg-[var(--verde-suave)] text-[var(--verde)]'
                              : 'bg-[var(--azul-claro)] text-[var(--azul)]'
                          }`}
                        >
                          {notif.type === 'price_change' ? (
                            <Tag className="w-4 h-4" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-[var(--azul)]">{notif.title}</h4>
                            {!notif.read && (
                              <span className="w-2 h-2 rounded-full bg-[var(--terracota)] shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-[var(--texto-secundario)] mt-1 leading-relaxed">{notif.message}</p>
                          <span className="text-[10px] text-slate-400 mt-2 block">
                            {new Date(notif.createdAt).toLocaleDateString('es-PE', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notif.id);
                        }}
                        className="text-slate-400 hover:text-[var(--terracota)] p-1.5 rounded-md opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                        title="Eliminar notificación"
                        aria-label="Eliminar notificación"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Notification Preferences */}
        {activeTab === 'preferences' && (
          <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--azul)]">Preferencias de Alertas</h4>
              <p className="text-xs text-[var(--texto-secundario)]">Selecciona qué tipos de avisos deseas recibir en el sitio.</p>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-[var(--arena-borde)] hover:bg-[var(--arena-clara)] cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={priceChanges}
                  onChange={(e) => setPriceChanges(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--azul)] rounded border-[var(--arena-borde)]"
                />
                <div>
                  <span className="block text-xs font-bold text-[var(--azul)]">Cambios de precio en favoritos</span>
                  <span className="text-[11px] text-[var(--texto-secundario)]">
                    Recibe una alerta inmediata cuando Gonzalo actualice el precio de un inmueble que tienes guardado.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-[var(--arena-borde)] hover:bg-[var(--arena-clara)] cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={newProperties}
                  onChange={(e) => setNewProperties(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--azul)] rounded border-[var(--arena-borde)]"
                />
                <div>
                  <span className="block text-xs font-bold text-[var(--azul)]">Nuevas propiedades publicadas</span>
                  <span className="text-[11px] text-[var(--texto-secundario)]">
                    Avisos cuando ingresen nuevos departamentos, casas o terrenos al catálogo.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-[var(--arena-borde)] hover:bg-[var(--arena-clara)] cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  checked={news}
                  onChange={(e) => setNews(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--azul)] rounded border-[var(--arena-borde)]"
                />
                <div>
                  <span className="block text-xs font-bold text-[var(--azul)]">Consejos y novedades inmobiliarias</span>
                  <span className="text-[11px] text-[var(--texto-secundario)]">
                    Artículos sobre tasas hipotecarias en Perú, impuestos y valorización de inmuebles.
                  </span>
                </div>
              </label>
            </div>

            {prefsSaved && (
              <div className="p-2.5 rounded-xl bg-[var(--verde-suave)] text-[var(--verde)] text-xs font-semibold flex items-center gap-2 border border-[var(--verde)]/20">
                <Check className="w-4 h-4 text-[var(--verde)]" />
                <span>Preferencias guardadas correctamente.</span>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSavePreferences}
                className="w-full py-2.5 rounded-xl font-semibold text-xs text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors"
              >
                Guardar preferencias
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
