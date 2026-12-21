import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, Star, Send, Trash2, CheckCircle2, Lock, Clock } from 'lucide-react';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { OpinionModerationStatus } from '../types/auth';
import { useAuth } from '../context/AuthContext';

interface AgentReview {
  id: string;
  userId: string;
  authorName: string;
  operation: 'Compra' | 'Venta' | 'Alquiler' | 'Asesoría';
  rating: number;
  text: string;
  status?: OpinionModerationStatus;
  createdAt: string;
}

const LOCAL_REVIEWS_KEY = 'gonzalo_chocano_agent_reviews';

export const TestimonialsSection: React.FC = () => {
  const { user, profile, isAdmin, openAuthModal, logActivity } = useAuth();

  const [reviews, setReviews] = useState<AgentReview[]>([]);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [authorName, setAuthorName] = useState('');
  const [operation, setOperation] = useState<AgentReview['operation']>('Compra');
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);

  useEffect(() => {
    if (profile?.displayName && !authorName) {
      setAuthorName(profile.displayName);
    } else if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [profile, user]);

  useEffect(() => {
    const loadLocalReviews = (): AgentReview[] => {
      try {
        const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
        const parsed = raw ? (JSON.parse(raw) as AgentReview[]) : [];
        return parsed.map((r) => ({ ...r, status: r.status || 'approved' }));
      } catch {
        return [];
      }
    };

    const currentUid = auth.currentUser?.uid || user?.uid;
    const syncMerged = (approvedList: AgentReview[], ownList: AgentReview[]) => {
      const localList = loadLocalReviews();
      const mergedMap = new Map<string, AgentReview>();
      localList.forEach((r) => mergedMap.set(r.id, r));
      approvedList.forEach((r) => mergedMap.set(r.id, r));
      ownList.forEach((r) => mergedMap.set(r.id, r));
      const visible = Array.from(mergedMap.values())
        .filter((r) => {
          const st = r.status || 'approved';
          if (st === 'approved') return true;
          if (isAdmin && st !== 'hidden') return true;
          if (currentUid && r.userId === currentUid && st !== 'hidden') return true;
          return false;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(visible);
    };

    let approvedRemote: AgentReview[] = [];
    let ownRemote: AgentReview[] = [];
    syncMerged([], []);

    const unsubscribers: (() => void)[] = [];
    try {
      const approvedQuery = query(
        collection(db, 'agentReviews'),
        where('status', '==', 'approved')
      );
      unsubscribers.push(
        onSnapshot(
          approvedQuery,
          (snapshot) => {
            const list: AgentReview[] = [];
            snapshot.forEach((docSnap) => {
              list.push({
                id: docSnap.id,
                ...(docSnap.data() as Omit<AgentReview, 'id'>),
              });
            });
            approvedRemote = list;
            syncMerged(approvedRemote, ownRemote);
          },
          () => {
            // fallback already loaded
          }
        )
      );

      if (auth.currentUser) {
        const ownQuery = query(
          collection(db, 'agentReviews'),
          where('userId', '==', auth.currentUser.uid)
        );
        unsubscribers.push(
          onSnapshot(
            ownQuery,
            (snapshot) => {
              const list: AgentReview[] = [];
              snapshot.forEach((docSnap) => {
                list.push({
                  id: docSnap.id,
                  ...(docSnap.data() as Omit<AgentReview, 'id'>),
                });
              });
              ownRemote = list;
              syncMerged(approvedRemote, ownRemote);
            },
            () => {
              // ignore
            }
          )
        );
      }
    } catch {
      // Fallback already loaded
    }

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [user?.uid, isAdmin]);

  const approvedReviews = reviews.filter((r) => (r.status || 'approved') === 'approved');
  const totalReviews = approvedReviews.length;
  const averageRating =
    totalReviews > 0
      ? (approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalReviews).toFixed(1)
      : '0.0';

  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  approvedReviews.forEach((r) => {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating || 0)));
    starCounts[rounded] = (starCounts[rounded] || 0) + 1;
  });

  const ratingLabels: Record<number, string> = {
    1: 'Mala experiencia',
    2: 'Regular',
    3: 'Buena atención',
    4: 'Muy buena asesoría',
    5: '¡Excelente servicio!',
  };

  const filteredReviews = starFilter
    ? reviews.filter((r) => Math.round(r.rating) === starFilter)
    : reviews;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal(
        'register',
        'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión.'
      );
      return;
    }

    const trimmedText = reviewText.trim();
    if (selectedRating < 1 || !trimmedText) return;

    setSubmitting(true);
    const resolvedName = (
      profile?.displayName ||
      user.displayName ||
      authorName.trim() ||
      user.email?.split('@')[0] ||
      'Cliente registrado'
    ).slice(0, 80);

    const reviewStatus: OpinionModerationStatus = isAdmin ? 'approved' : 'pending';
    const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newReview: AgentReview = {
      id: reviewId,
      userId: auth.currentUser?.uid || user.uid,
      authorName: resolvedName,
      operation,
      rating: selectedRating,
      text: trimmedText.slice(0, 400),
      status: reviewStatus,
      createdAt: new Date().toISOString(),
    };

    const updated = [newReview, ...reviews];
    setReviews(updated);
    try {
      localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'agentReviews', reviewId), {
          userId: auth.currentUser.uid,
          authorName: newReview.authorName,
          operation: newReview.operation,
          rating: newReview.rating,
          text: newReview.text,
          status: reviewStatus,
          createdAt: newReview.createdAt,
        });
      } catch (err) {
        console.warn('Firestore review save fallback to local:', err);
      }
    }

    logActivity({
      eventType: 'opinion_submitted',
      summary: `Opinó sobre tu atención (${selectedRating}★ · ${operation}): "${trimmedText.slice(0, 80)}"`,
      section: 'Testimonios',
      operation,
      rating: selectedRating,
    });

    setReviewText('');
    setSelectedRating(0);
    setHoverRating(0);
    setSubmitting(false);
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 5000);
  };

  const handleDeleteReview = async (review: AgentReview) => {
    const filtered = reviews.filter((r) => r.id !== review.id);
    setReviews(filtered);
    try {
      localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(filtered));
    } catch {
      // ignore
    }

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'agentReviews', review.id));
      } catch {
        // ignore
      }
    }
  };

  return (
    <section className="py-14 sm:py-20 bg-white border-t border-[var(--arena-borde)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-4 sm:p-8 lg:p-10 rounded-3xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] shadow-2xs space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-white text-[var(--oro)] flex items-center justify-center mx-auto mb-3 border border-[var(--arena-borde)]">
              <MessageSquareQuote className="w-6 h-6 stroke-[1.8]" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-1.5 block">
              Testimonios y Calificaciones
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--azul)] tracking-tight">
              Opiniones de mis clientes
            </h2>
            <p className="text-[var(--texto-secundario)] text-xs sm:text-sm mt-2 leading-relaxed">
              Conoce la experiencia de quienes compraron, vendieron o alquilaron conmigo, y deja tu calificación con estrellas.
            </p>
            <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-3.5 rounded-full" aria-hidden="true" />
          </div>

          {/* Rating Summary + Classic Star Breakdown Bars */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-white p-4 sm:p-6 rounded-2xl border border-[var(--arena-borde)] shadow-2xs">
            {/* Average Score Box */}
            <div className="md:col-span-4 text-center md:border-r md:border-[var(--arena-borde)] md:pr-6 space-y-1.5">
              <div className="text-4xl sm:text-5xl font-extrabold text-[var(--azul)] tracking-tight tabular-nums">
                {averageRating}
              </div>
              <div className="flex items-center justify-center gap-1" aria-label={`Promedio ${averageRating} de 5`}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const avgNum = parseFloat(averageRating);
                  const filled = star <= Math.round(avgNum);
                  return (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        filled && totalReviews > 0
                          ? 'fill-[var(--oro)] text-[var(--oro)]'
                          : 'text-[var(--arena-borde)]'
                      }`}
                    />
                  );
                })}
              </div>
              <p className="text-xs font-semibold text-[var(--texto-secundario)] pt-0.5">
                {totalReviews === 0
                  ? 'Sin opiniones aún'
                  : totalReviews === 1
                  ? 'Basado en 1 opinión'
                  : `Basado en ${totalReviews} opiniones`}
              </p>
            </div>

            {/* 5-to-1 Star Progress Bars */}
            <div className="md:col-span-8 space-y-2">
              {[5, 4, 3, 2, 1].map((starNum) => {
                const count = starCounts[starNum] || 0;
                const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                const isFiltered = starFilter === starNum;

                return (
                  <button
                    key={starNum}
                    type="button"
                    onClick={() => setStarFilter((prev) => (prev === starNum ? null : starNum))}
                    className={`w-full flex items-center gap-3 px-2 py-1 rounded-lg transition-colors text-left cursor-pointer ${
                      isFiltered ? 'bg-[var(--oro-suave)] ring-1 ring-[var(--oro)]' : 'hover:bg-[var(--arena-clara)]'
                    }`}
                    title={`Filtrar opiniones de ${starNum} ${starNum === 1 ? 'estrella' : 'estrellas'}`}
                  >
                    <div className="flex items-center gap-1 w-12 shrink-0 text-xs font-bold text-[var(--azul)]">
                      <span>{starNum}</span>
                      <Star className="w-3.5 h-3.5 fill-[var(--oro)] text-[var(--oro)]" />
                    </div>

                    <div className="flex-1 h-2.5 bg-[var(--arena-suave)] border border-[var(--arena-borde)]/50 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--oro)] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="w-16 text-right text-[11px] font-semibold text-[var(--texto-secundario)] shrink-0 tabular-nums">
                      {count} ({pct}%)
                    </div>
                  </button>
                );
              })}

              {starFilter !== null && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStarFilter(null)}
                    className="text-[11px] font-bold text-[var(--terracota)] hover:underline cursor-pointer"
                  >
                    Mostrar todas las estrellas
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Star Picker & Review Form */}
          <form
            onSubmit={handleSubmitReview}
            className="bg-white p-5 sm:p-6 rounded-2xl border border-[var(--arena-borde)] shadow-2xs space-y-4"
          >
            {submittedNotice && (
              <div className="p-3 rounded-xl bg-[var(--verde-suave)] border border-[var(--verde)]/30 text-[var(--verde)] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-[var(--verde)] shrink-0" />
                <span>
                  {isAdmin
                    ? '¡Muchas gracias! Tu calificación y opinión ya fueron publicadas.'
                    : '¡Muchas gracias! Tu opinión fue recibida y aparecerá públicamente tras ser aprobada.'}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--azul)]">
                  {selectedRating > 0 && user ? 'Tu calificación seleccionada:' : 'Califica mi asesoría inmobiliaria'}
                </h3>
                <p className="text-xs text-[var(--texto-secundario)] mt-0.5">
                  {!user
                    ? 'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión'
                    : hoverRating > 0
                    ? ratingLabels[hoverRating]
                    : selectedRating > 0
                    ? `${selectedRating} de 5 estrellas · ${ratingLabels[selectedRating]}`
                    : 'Selecciona de 1 a 5 estrellas para escribir tu opinión'}
                </p>
              </div>

              <div
                className="flex items-center gap-0.5 sm:gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isActive = user ? starValue <= (hoverRating || selectedRating) : starValue <= hoverRating;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      onMouseEnter={() => setHoverRating(starValue)}
                      onClick={() => {
                        if (!user) {
                          openAuthModal(
                            'register',
                            'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión.'
                          );
                          return;
                        }
                        setSelectedRating(starValue);
                      }}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                      aria-label={`Calificar con ${starValue} ${starValue === 1 ? 'estrella' : 'estrellas'}`}
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          isActive
                            ? 'fill-[var(--oro)] text-[var(--oro)] drop-shadow-2xs'
                            : 'text-[var(--arena-borde)] hover:text-[var(--oro)]/70'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {!user && (
              <div className="pt-3 border-t border-[var(--arena-borde)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[var(--texto-secundario)]">
                  <Lock className="w-4 h-4 text-[var(--azul)] shrink-0" />
                  <span>Para calificar con estrellas y dejar un comentario debes iniciar sesión o registrarte.</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal(
                      'register',
                      'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión.'
                    )
                  }
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                >
                  Registrarme / Iniciar sesión
                </button>
              </div>
            )}

            {user && selectedRating > 0 && (
              <div className="pt-4 border-t border-[var(--arena-borde)]/70 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[var(--azul)] mb-1">
                      Tu nombre *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Ej. María Fernanda López"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-[var(--arena-clara)] focus:bg-white text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[var(--azul)] mb-1">
                      Servicio realizado
                    </label>
                    <select
                      value={operation}
                      onChange={(e) => setOperation(e.target.value as AgentReview['operation'])}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-[var(--arena-clara)] focus:bg-white text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] cursor-pointer"
                    >
                      <option value="Compra">Compra de inmueble</option>
                      <option value="Venta">Venta de propiedad</option>
                      <option value="Alquiler">Alquiler</option>
                      <option value="Asesoría">Asesoría / Tasación</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[var(--azul)] mb-1">
                    Tu comentario u opinión *
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={400}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Cuéntanos cómo fue tu experiencia trabajando con Gonzalo Chocano..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-[var(--arena-clara)] focus:bg-white text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] text-slate-400">
                    {reviewText.length}/400 caracteres
                  </span>
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedRating(0);
                        setReviewText('');
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--texto-secundario)] hover:text-[var(--azul)] hover:bg-[var(--arena-clara)] transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !reviewText.trim()}
                      className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Publicar opinión</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>

          {/* Reviews List */}
          {filteredReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredReviews.map((rev) => {
                const canDelete =
                  isAdmin ||
                  (user && (rev.userId === user.uid || rev.userId === auth.currentUser?.uid));

                return (
                  <div
                    key={rev.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-[var(--arena-borde)] shadow-2xs flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--arena-clara)] text-[var(--azul)] font-extrabold text-xs flex items-center justify-center shrink-0 border border-[var(--arena-borde)]">
                            {rev.authorName.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-[var(--azul)] truncate">
                                {rev.authorName}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[var(--azul-claro)] text-[var(--azul)] text-[10px] font-semibold">
                                {rev.operation}
                              </span>
                              {rev.status === 'pending' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--oro-suave)] border border-[var(--oro)]/40 text-[var(--azul)] text-[10px] font-bold">
                                  <Clock className="w-3 h-3 text-[var(--oro)]" />
                                  Pendiente de aprobación
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <div className="flex items-center gap-0.5" aria-label={`${rev.rating} de 5 estrellas`}>
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star
                                    key={s}
                                    className={`w-3.5 h-3.5 ${
                                      s <= rev.rating
                                        ? 'fill-[var(--oro)] text-[var(--oro)]'
                                        : 'text-[var(--arena-borde)]'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-[10px] text-slate-400">
                                {new Date(rev.createdAt).toLocaleDateString('es-PE', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev)}
                            className="p-1.5 text-slate-400 hover:text-[var(--terracota)] rounded-lg hover:bg-[var(--terracota-suave)] transition-colors shrink-0 cursor-pointer"
                            title="Eliminar opinión"
                            aria-label="Eliminar opinión"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[var(--texto-secundario)] mt-3 leading-relaxed break-words">
                        "{rev.text}"
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 px-4 rounded-2xl bg-white border border-dashed border-[var(--arena-borde)]">
              <p className="text-xs sm:text-sm text-[var(--texto-secundario)]">
                {starFilter !== null
                  ? `No hay opiniones con ${starFilter} ${starFilter === 1 ? 'estrella' : 'estrellas'} por el momento.`
                  : 'Aún no hay opiniones publicadas. ¡Toca las estrellas arriba para dejar la primera!'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
