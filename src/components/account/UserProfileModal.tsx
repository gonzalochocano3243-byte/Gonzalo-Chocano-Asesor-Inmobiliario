import React, { useState } from 'react';
import { X, User, Phone, Lock, Trash2, Check, AlertCircle, Loader2, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, profile, updateUserProfile, deleteUserAccount } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  React.useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
    }
  }, [profile, isOpen]);

  if (!isOpen || !user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword) {
      if (newPassword.length < 6) {
        setError('La nueva contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    setLoading(true);
    try {
      await updateUserProfile({
        displayName,
        phone,
        newPassword: newPassword || undefined,
      });
      setSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Error al actualizar el perfil.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    try {
      await deleteUserAccount();
      onClose();
    } catch (err: any) {
      setError('Por seguridad, para eliminar tu cuenta debes haber iniciado sesión recientemente. Intenta cerrar e iniciar sesión de nuevo.');
      setConfirmDelete(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] flex flex-col max-h-[90dvh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--azul)] text-white flex items-center justify-center font-bold text-base shadow-xs">
              {(profile?.displayName || user.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--azul)] leading-tight">Mi Perfil</h3>
              <p className="text-xs text-[var(--texto-secundario)]">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-lg text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center"
            aria-label="Cerrar modal de perfil"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--terracota-suave)] text-[var(--terracota)] border border-[var(--terracota)]/25 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--verde-suave)] text-[var(--verde)] border border-[var(--verde)]/25 text-xs">
              <Check className="w-4 h-4 text-[var(--verde)] shrink-0" />
              <span>¡Perfil actualizado con éxito!</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--azul)] mb-1">Nombre completo</label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--azul)] mb-1">Teléfono / WhatsApp</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+51 987 654 321"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--arena-borde)]">
            <h4 className="text-xs font-bold text-[var(--azul)] mb-2 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[var(--oro)]" />
              <span>Cambiar contraseña (opcional)</span>
            </h4>
            <div className="space-y-2.5">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nueva contraseña (mínimo 6 caracteres)"
                className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
              />
              {newPassword && (
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirma la nueva contraseña"
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
                />
              )}
            </div>
          </div>

          {/* Delete Account Zone */}
          <div className="pt-4 border-t border-[var(--arena-borde)]">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-semibold text-[var(--terracota)] hover:text-[var(--terracota-hover)] hover:underline flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar mi cuenta y todos mis datos</span>
              </button>
            ) : (
              <div className="p-3 bg-[var(--terracota-suave)] rounded-xl border border-[var(--terracota)]/25 text-xs text-[var(--morado)] space-y-2">
                <p className="font-semibold">¿Seguro que deseas eliminar tu cuenta permanentemente?</p>
                <p className="text-[11px] text-[var(--terracota)]">Se borrarán tus favoritos, búsquedas guardadas y notificaciones.</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={loading}
                    className="px-3 py-1.5 bg-[var(--rojo)] text-white rounded-lg font-semibold hover:bg-[var(--rojo-hover)] transition-colors"
                  >
                    Sí, eliminar cuenta
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 bg-white text-[var(--azul)] border border-[var(--arena-borde)] rounded-lg hover:bg-[var(--arena-clara)] transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] py-2.5 rounded-xl font-semibold text-sm text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                'Guardar cambios'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
