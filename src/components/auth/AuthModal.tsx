import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, Phone, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    authModalTab,
    authPromptReason,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    loginWithApple,
    loginWithMicrosoft,
    resetPassword,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>(authModalTab);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsRegistrationHint, setNeedsRegistrationHint] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('+51 ');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // Forgot password mode
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  // Keep active tab in sync when opened from outside
  React.useEffect(() => {
    setActiveTab(authModalTab);
    setError(null);
    setNeedsRegistrationHint(false);
    setSuccessMessage(null);
    setIsForgotPassword(false);
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (isForgotPassword) {
      if (!email || !email.includes('@')) {
        setError('Por favor ingresa un correo electrónico válido.');
        return;
      }
      setLoading(true);
      try {
        await resetPassword(email);
        setSuccessMessage('Te hemos enviado un enlace de recuperación a tu correo. Revisa tu bandeja de entrada o spam.');
        setIsForgotPassword(false);
      } catch (err: any) {
        setError(translateFirebaseError(err.code || err.message));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (activeTab === 'login') {
      if (!email || !password) {
        setError('Por favor completa todos los campos.');
        setNeedsRegistrationHint(false);
        return;
      }
      setLoading(true);
      setNeedsRegistrationHint(false);
      try {
        await loginWithEmail(email, password);
        closeAuthModal();
      } catch (err: any) {
        const codeOrMsg = String(err?.code || err?.message || '').toLowerCase();
        if (codeOrMsg.includes('user-not-found') || codeOrMsg.includes('invalid-credential')) {
          setNeedsRegistrationHint(true);
        }
        setError(translateFirebaseError(err?.code || err?.message));
      } finally {
        setLoading(false);
      }
    } else {
      // Register
      if (!displayName.trim() || !email || !password) {
        setError('Por favor completa todos los campos obligatorios.');
        return;
      }
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (!privacyAccepted) {
        setError('Debes aceptar la política de privacidad y tratamiento de datos para registrarte.');
        return;
      }

      setLoading(true);
      try {
        await registerWithEmail({
          email,
          pass: password,
          displayName,
          phone,
          privacyAccepted,
        });
        closeAuthModal();
      } catch (err: any) {
        setError(translateFirebaseError(err.code || err.message));
      } finally {
        setLoading(false);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithGoogle();
      closeAuthModal();
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(translateFirebaseError(err.code || err.message));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithApple();
      closeAuthModal();
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(translateFirebaseError(err.code || err.message, 'Apple'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMicrosoftSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await loginWithMicrosoft();
      closeAuthModal();
    } catch (err: any) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(translateFirebaseError(err.code || err.message, 'Microsoft'));
      }
    } finally {
      setLoading(false);
    }
  };

  const translateFirebaseError = (codeOrMsg: string, providerName?: string) => {
    const code = String(codeOrMsg || '').toLowerCase();
    if (code.includes('admin-email-unverified')) {
      return 'Por seguridad, el acceso de administrador requiere correo verificado. Hemos enviado un enlace de verificación a tu bandeja o utiliza el botón "Continuar con Google".';
    }
    if (code.includes('admin-use-google')) {
      return 'El acceso administrativo requiere Firebase Auth activo. Usa "Continuar con Google" para iniciar sesión de forma segura y verificada.';
    }
    if (code.includes('operation-not-allowed')) {
      return `El inicio de sesión con ${providerName || 'este proveedor'} aún no está activado en Firebase Console (Authentication → Sign-in method).`;
    }
    if (code.includes('account-exists-with-different-credential')) {
      return 'Ya existe una cuenta registrada con ese correo usando otro método de inicio de sesión.';
    }
    if (code.includes('user-not-found')) {
      return 'No tienes una cuenta registrada con este correo. Debes registrarte primero antes de iniciar sesión.';
    }
    if (code.includes('wrong-password')) {
      return 'Contraseña incorrecta. Por favor verifica tus datos e intenta de nuevo.';
    }
    if (code.includes('invalid-credential')) {
      return 'Correo no registrado o contraseña incorrecta. Si aún no creas tu cuenta, debes registrarte antes de iniciar sesión.';
    }
    if (code.includes('email-already-in-use')) {
      return 'Este correo ya se encuentra registrado. Por favor pulsa en "Iniciar sesión".';
    }
    if (code.includes('weak-password')) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (code.includes('invalid-email')) {
      return 'El formato de correo no es válido (ejemplo: usuario@correo.com).';
    }
    if (code.includes('popup-blocked')) {
      return `El navegador bloqueó la ventana emergente de ${providerName || 'inicio de sesión'}. Permite las ventanas emergentes para continuar.`;
    }
    if (code.includes('popup-closed-by-user')) {
      return `Se cerró la ventana de ${providerName || 'inicio de sesión'} antes de finalizar.`;
    }
    if (code.includes('too-many-requests')) {
      return 'Demasiados intentos fallidos. Por seguridad, espera unos instantes antes de volver a intentar.';
    }
    return 'No se pudo completar el inicio de sesión. Verifica tus datos y vuelve a intentar.';
  };

  return (
    <>
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) closeAuthModal();
        }}
        className="fixed inset-0 z-50 flex justify-center overflow-y-auto p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
      >
        <div
          className="relative my-auto w-full max-w-sm max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-2xl overflow-hidden border border-[var(--arena-borde)] animate-in zoom-in-95 duration-200"
          role="dialog"
          aria-modal="true"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={closeAuthModal}
            className="absolute top-2.5 right-2.5 z-20 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-white text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] shadow-xs border border-[var(--arena-borde)] transition-colors"
            aria-label="Cerrar modal de autenticación"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Modal Header Tabs */}
          <div className="shrink-0 pt-4 px-5 pb-3 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)]">
            <div className="text-center mb-3 pr-6 pl-6">
              <span className="text-[10px] font-bold tracking-[0.18em] text-[var(--azul)] uppercase block">
                Gonzalo Chocano · Asesor Inmobiliario
              </span>
              <h2 className="text-lg font-bold text-[var(--azul)] mt-0.5">
                {isForgotPassword ? 'Recuperar contraseña' : activeTab === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
              </h2>
            </div>

            {!isForgotPassword && (
              <div className="flex p-1 bg-[var(--arena-suave)] rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setError(null);
                    setNeedsRegistrationHint(false);
                  }}
                  className={`flex-1 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                    activeTab === 'login'
                      ? 'bg-white text-[var(--azul)] shadow-xs'
                      : 'text-[var(--texto-secundario)] hover:text-[var(--azul)]'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setError(null);
                    setNeedsRegistrationHint(false);
                  }}
                  className={`flex-1 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
                    activeTab === 'register'
                      ? 'bg-white text-[var(--azul)] shadow-xs'
                      : 'text-[var(--texto-secundario)] hover:text-[var(--azul)]'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>
            )}
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3">
            {/* Contextual Reason Banner */}
            {authPromptReason && !isForgotPassword && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] border border-[var(--arena-borde)] text-xs font-medium leading-snug">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--azul)]" />
                <span>{authPromptReason}</span>
              </div>
            )}

            {/* Feedback Messages */}
            {error && (
              <div className="p-2.5 rounded-xl bg-[var(--terracota-suave)] text-[var(--terracota)] border border-[var(--terracota)]/25 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {needsRegistrationHint && activeTab === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('register');
                      setError(null);
                      setNeedsRegistrationHint(false);
                    }}
                    className="w-full py-1.5 px-3 rounded-lg bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-bold text-[11px] transition-colors cursor-pointer"
                  >
                    Registrarme primero con este correo →
                  </button>
                )}
              </div>
            )}

            {successMessage && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--verde-suave)] text-[var(--verde)] border border-[var(--verde)]/25 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--verde)]" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Register: Full Name */}
            {!isForgotPassword && activeTab === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--azul)] mb-1">
                  Nombre completo <span className="text-[var(--terracota)]">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. Juan Pérez"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-[var(--azul)] mb-1">
                Correo electrónico <span className="text-[var(--terracota)]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Register: Phone Number */}
            {!isForgotPassword && activeTab === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--azul)] mb-1">
                  Teléfono / WhatsApp <span className="text-slate-400 font-normal">(Opcional)</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+51 987 654 321"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] focus:border-transparent transition-all"
                  />
                </div>
              </div>
            )}

            {/* Password Field */}
            {!isForgotPassword && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[var(--azul)]">
                    Contraseña <span className="text-[var(--terracota)]">*</span>
                  </label>
                  {activeTab === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setError(null);
                        setSuccessMessage(null);
                      }}
                      className="text-xs font-medium text-[var(--terracota)] hover:text-[var(--terracota-hover)] hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[var(--azul)]"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Register: Privacy Policy Checkbox (Mandatory for Peru Ley 29733) */}
            {!isForgotPassword && activeTab === 'register' && (
              <div className="flex items-start gap-2 pt-0.5">
                <input
                  id="privacy-check"
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[var(--azul)] rounded border-[var(--arena-borde)] focus:ring-[var(--azul)]"
                />
                <label htmlFor="privacy-check" className="text-[11px] text-[var(--texto-secundario)] leading-tight">
                  Acepto la{' '}
                  <button
                    type="button"
                    onClick={() => setIsPrivacyModalOpen(true)}
                    className="text-[var(--terracota)] font-semibold underline hover:text-[var(--terracota-hover)]"
                  >
                    política de privacidad
                  </button>{' '}
                  y autorizo que la plataforma registre mi actividad (propiedades vistas, favoritos, búsquedas y opiniones) para mejorar el servicio y contactarme, conforme a la Ley N° 29733 del Perú.
                </label>
              </div>
            )}

            {/* Primary Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 min-h-[44px] rounded-xl font-semibold text-sm text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] active:scale-[0.99] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : isForgotPassword ? (
                'Enviar correo de recuperación'
              ) : activeTab === 'login' ? (
                'Iniciar sesión'
              ) : (
                'Crear mi cuenta'
              )}
            </button>

            {/* Forgot password back to login button */}
            {isForgotPassword && (
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setError(null);
                }}
                className="w-full py-2 text-xs font-semibold text-[var(--texto-secundario)] hover:text-[var(--azul)]"
              >
                ← Volver a Iniciar sesión
              </button>
            )}

            {/* Divider */}
            {!isForgotPassword && (
              <>
                <div className="relative my-2.5 flex items-center justify-center">
                  <div className="border-t border-[var(--arena-borde)] w-full" />
                  <span className="bg-white px-3 text-[11px] text-slate-400 font-medium uppercase tracking-wider shrink-0">
                    O continúa con
                  </span>
                </div>

                {/* Social Sign In Buttons (Google, Apple, Microsoft / Windows) */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full py-2.5 min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continuar con Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAppleSignIn}
                    disabled={loading}
                    className="w-full py-2.5 min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                    </svg>
                    <span>Continuar con Apple</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMicrosoftSignIn}
                    disabled={loading}
                    className="w-full py-2.5 min-h-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#F25022" d="M1 1h10.5v10.5H1z" />
                      <path fill="#7FBA00" d="M12.5 1H23v10.5H12.5z" />
                      <path fill="#00A4EF" d="M1 12.5h10.5V23H1z" />
                      <path fill="#FFB900" d="M12.5 12.5H23V23H12.5z" />
                    </svg>
                    <span>Continuar con Microsoft (Windows)</span>
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      </div>

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal isOpen={isPrivacyModalOpen} onClose={() => setIsPrivacyModalOpen(false)} />
    </>
  );
};
