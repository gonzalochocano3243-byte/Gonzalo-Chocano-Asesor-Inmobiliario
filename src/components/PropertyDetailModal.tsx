import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MapPin,
  Bed,
  Bath,
  Car,
  Package,
  Maximize2,
  CheckCircle2,
  Building,
  Compass,
  MessageCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Calendar,
  Layers,
  Sparkles,
  Heart,
  Scale,
  Bell,
  Share2,
  Check,
  Send,
  MessageSquare,
  Trash2,
  Copy,
  Link2,
  Star,
  Lock,
  Clock,
  FileCheck2,
  Video,
  AlertTriangle,
} from 'lucide-react';
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Property, siteData, formatPricePerM2 } from '../data/siteData';
import { OpinionModerationStatus } from '../types/auth';
import { useAuth } from '../context/AuthContext';
import { AgentPortraitAvatar } from './AgentBrandLogo';

interface PropertyComment {
  id: string;
  userId: string;
  authorName: string;
  rating?: number;
  text: string;
  status?: OpinionModerationStatus;
  propertyTitle?: string;
  createdAt: string;
}

interface PropertyDetailModalProps {
  property: Property | null;
  onClose: () => void;
  onSelectProperty?: (property: Property) => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  onClose,
  onSelectProperty,
}) => {
  const {
    user,
    isAdmin,
    properties,
    isFavorite,
    toggleFavorite,
    togglePriceAlert,
    favorites,
    isComparing,
    addToCompare,
    removeFromCompare,
    profile,
    openAuthModal,
    logActivity,
  } = useAuth();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isPortraitImage, setIsPortraitImage] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'amenities' | 'map'>('info');
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(0);
  const [shareWindowOpen, setShareWindowOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Comments & Rating state
  const [comments, setComments] = useState<PropertyComment[]>([]);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentSubmittedNotice, setCommentSubmittedNotice] = useState<string | null>(null);

  const logActivityRef = useRef(logActivity);
  useEffect(() => {
    logActivityRef.current = logActivity;
  }, [logActivity]);

  useEffect(() => {
    setActiveImageIndex(0);
    setIsPortraitImage(false);
    setActiveTab('info');
    setActiveLevelIndex(0);
    setShareWindowOpen(false);
    setShareCopied(false);
    setCopyFeedback(null);
    setSelectedRating(0);
    setHoverRating(0);
    setCommentText('');
    setCommentSubmittedNotice(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }

    if (property) {
      document.body.style.overflow = 'hidden';
      const propId = property.id;
      const propTitle = property.title;
      const openedAt = Date.now();
      return () => {
        document.body.style.overflow = 'unset';
        const durationSeconds = Math.max(1, Math.round((Date.now() - openedAt) / 1000));
        logActivityRef.current({
          eventType: 'property_view',
          summary: `Vio "${propTitle}" (${durationSeconds}s)`,
          propertyId: propId,
          propertyTitle: propTitle,
          section: 'Detalle de propiedad',
          durationSeconds,
        });
      };
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [property?.id]);

  // Load moderated property comments from Firestore + localStorage fallback
  useEffect(() => {
    if (!property) {
      setComments([]);
      return;
    }

    const localKey = `gonzalo_chocano_comments_${property.id}`;
    const loadLocalComments = (): PropertyComment[] => {
      try {
        const raw = localStorage.getItem(localKey);
        const parsed = raw ? (JSON.parse(raw) as PropertyComment[]) : [];
        return parsed.map((c) => ({ ...c, status: c.status || 'approved' }));
      } catch {
        return [];
      }
    };

    const currentUid = auth.currentUser?.uid || user?.uid;
    const syncMerged = (approvedList: PropertyComment[], ownList: PropertyComment[]) => {
      const localList = loadLocalComments();
      const mergedMap = new Map<string, PropertyComment>();
      localList.forEach((c) => mergedMap.set(c.id, c));
      approvedList.forEach((c) => mergedMap.set(c.id, c));
      ownList.forEach((c) => mergedMap.set(c.id, c));
      const visible = Array.from(mergedMap.values())
        .filter((c) => {
          const st = c.status || 'approved';
          if (st === 'approved') return true;
          if (isAdmin && st !== 'hidden') return true;
          if (currentUid && c.userId === currentUid && st !== 'hidden') return true;
          return false;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setComments(visible);
    };

    let approvedRemote: PropertyComment[] = [];
    let ownRemote: PropertyComment[] = [];
    syncMerged([], []);

    const unsubscribers: (() => void)[] = [];
    try {
      const approvedQuery = query(
        collection(db, 'properties', property.id, 'comments'),
        where('status', '==', 'approved')
      );
      unsubscribers.push(
        onSnapshot(
          approvedQuery,
          (snapshot) => {
            const list: PropertyComment[] = [];
            snapshot.forEach((docSnap) => {
              list.push({
                id: docSnap.id,
                ...(docSnap.data() as Omit<PropertyComment, 'id'>),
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
          collection(db, 'properties', property.id, 'comments'),
          where('userId', '==', auth.currentUser.uid)
        );
        unsubscribers.push(
          onSnapshot(
            ownQuery,
            (snapshot) => {
              const list: PropertyComment[] = [];
              snapshot.forEach((docSnap) => {
                list.push({
                  id: docSnap.id,
                  ...(docSnap.data() as Omit<PropertyComment, 'id'>),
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
      // Fallback already loaded from localStorage
    }

    return () => {
      unsubscribers.forEach((u) => u());
    };
  }, [property, user?.uid, isAdmin]);

  if (!property) return null;

  const isFav = isFavorite(property.id);
  const favItem = favorites[property.id];
  const inCompare = isComparing(property.id);
  const gallery = property.gallery && property.gallery.length > 0 ? property.gallery : [property.image];

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?prop=${property.id}#propiedades`
      : '';
  const shareTitle = `${property.title} | Gonzalo Chocano · Asesor Inmobiliario`;
  const shareText = `Mira esta propiedad en ${property.district}: "${property.title}" (${property.operation}) - ${property.price}`;

  const copyTextToClipboard = async (textToCopy: string, feedbackMessage: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch {
      // Fallback for restricted clipboard contexts
    }
    setShareCopied(true);
    setCopyFeedback(feedbackMessage);
    setTimeout(() => {
      setShareCopied(false);
      setCopyFeedback(null);
    }, 2800);
  };

  const handleOpenShareWindow = () => {
    setShareWindowOpen(true);
  };

  const ratingLabels: Record<number, string> = {
    1: 'Mala',
    2: 'Regular',
    3: 'Buena',
    4: 'Muy buena',
    5: 'Excelente',
  };

  const approvedComments = comments.filter((c) => (c.status || 'approved') === 'approved');
  const ratedComments = approvedComments.filter((c) => typeof c.rating === 'number' && c.rating >= 1);
  const averageRating =
    ratedComments.length > 0
      ? (ratedComments.reduce((acc, c) => acc + (c.rating || 0), 0) / ratedComments.length).toFixed(1)
      : null;

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('register', 'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión sobre esta propiedad.');
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed || selectedRating < 1) return;

    setSubmittingComment(true);
    const authorName = (
      profile?.displayName ||
      user.displayName ||
      user.email?.split('@')[0] ||
      'Usuario registrado'
    ).slice(0, 80);
    const commentStatus: OpinionModerationStatus = isAdmin ? 'approved' : 'pending';
    const commentId = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newComment: PropertyComment = {
      id: commentId,
      userId: auth.currentUser?.uid || user.uid,
      authorName,
      rating: selectedRating,
      text: trimmed.slice(0, 280),
      status: commentStatus,
      propertyTitle: property.title.slice(0, 180),
      createdAt: new Date().toISOString(),
    };

    const localKey = `gonzalo_chocano_comments_${property.id}`;
    const updatedList = [newComment, ...comments];
    setComments(updatedList);
    try {
      localStorage.setItem(localKey, JSON.stringify(updatedList));
    } catch {
      // ignore storage errors
    }

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'properties', property.id, 'comments', commentId), {
          userId: auth.currentUser.uid,
          authorName: newComment.authorName,
          rating: newComment.rating,
          text: newComment.text,
          status: commentStatus,
          propertyTitle: newComment.propertyTitle,
          createdAt: newComment.createdAt,
        });
      } catch (err) {
        console.warn('Firestore comment write fallback to local:', err);
      }
    }

    logActivity({
      eventType: 'opinion_submitted',
      summary: `Opinó (${selectedRating}★) sobre "${property.title}": "${trimmed.slice(0, 80)}"`,
      propertyId: property.id,
      propertyTitle: property.title,
      section: 'Opiniones de propiedad',
      rating: selectedRating,
    });

    setCommentText('');
    setSelectedRating(0);
    setHoverRating(0);
    setSubmittingComment(false);
    setCommentSubmittedNotice(
      isAdmin
        ? 'Tu opinión ya fue publicada.'
        : 'Tu opinión fue enviada y aparecerá públicamente en cuanto sea aprobada.'
    );
    setTimeout(() => setCommentSubmittedNotice(null), 5000);
  };

  const handleDeleteComment = async (comment: PropertyComment) => {
    const localKey = `gonzalo_chocano_comments_${property.id}`;
    const filtered = comments.filter((c) => c.id !== comment.id);
    setComments(filtered);
    try {
      localStorage.setItem(localKey, JSON.stringify(filtered));
    } catch {
      // ignore
    }

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'properties', property.id, 'comments', comment.id));
      } catch {
        // ignore
      }
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : gallery.length - 1));
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveImageIndex((prev) => (prev < gallery.length - 1 ? prev + 1 : 0));
  };

  const getWhatsAppPropertyUrl = (actionType: 'consult' | 'visit') => {
    if (actionType === 'consult' && property.whatsappMessage) {
      const customText = property.whatsappMessage.replace('{{price}}', property.price);
      return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(customText)}`;
    }
    const userName = profile?.displayName ? ` Soy ${profile.displayName}.` : '';
    const userPhone = profile?.phone ? ` Mi teléfono es ${profile.phone}.` : '';
    const actionText =
      actionType === 'visit'
        ? `Hola Gonzalo,${userName} me gustaría coordinar una visita presencial para la propiedad: "${property.title}" (${property.operation}) en ${property.location}.${userPhone}`
        : `Hola Gonzalo,${userName} deseo recibir la ficha técnica y detalles completos de la propiedad: "${property.title}" (${property.operation}) en ${property.location}.${userPhone}`;
    return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(actionText)}`;
  };

  const handleTogglePriceAlert = async () => {
    if (!user || !isFav) {
      await toggleFavorite(property.id);
      return;
    }
    await togglePriceAlert(property.id, !favItem?.priceAlert);
  };

  const pricePerM2Label = property.showPricePerM2 ? formatPricePerM2(property) : null;
  const priceAlertActive = Boolean(isFav && favItem?.priceAlert);
  const safeImageIndex = activeImageIndex < gallery.length ? activeImageIndex : 0;

  const googleMapsUrl =
    property.mapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${property.coords.lat},${property.coords.lng}`;

  // OpenStreetMap embed URL (wider area without exact pin when approximateLocation is set)
  const deltaLon = property.approximateLocation ? 0.035 : 0.007;
  const deltaLat = property.approximateLocation ? 0.025 : 0.005;
  const bbox = `${property.coords.lng - deltaLon}%2C${property.coords.lat - deltaLat}%2C${
    property.coords.lng + deltaLon
  }%2C${property.coords.lat + deltaLat}`;
  const osmEmbedUrl = property.approximateLocation
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`
    : `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${property.coords.lat}%2C${property.coords.lng}`;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-[var(--arena-borde)] overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Action Buttons (Favorite, Compare, Close) */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-center gap-2">
          {/* Favorite Button */}
          <button
            type="button"
            onClick={() => toggleFavorite(property.id)}
            className={`min-w-[40px] min-h-[40px] p-2.5 rounded-full backdrop-blur-md shadow-lg transition-transform active:scale-95 flex items-center justify-center ${
              isFav ? 'bg-[var(--terracota)] text-white' : 'bg-[var(--azul)]/80 hover:bg-[var(--azul)] text-white'
            }`}
            title={!user ? 'Regístrate para guardar en favoritos' : isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            aria-label="Favorito"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>

          {/* Compare Button */}
          <button
            type="button"
            onClick={() => (inCompare ? removeFromCompare(property.id) : addToCompare(property.id))}
            className={`min-w-[40px] min-h-[40px] p-2.5 rounded-full backdrop-blur-md shadow-lg transition-transform active:scale-95 flex items-center justify-center ${
              inCompare ? 'bg-[var(--morado)] text-white' : 'bg-[var(--azul)]/80 hover:bg-[var(--azul)] text-white'
            }`}
            title={!user ? 'Regístrate para comparar' : inCompare ? 'Quitar de comparador' : 'Agregar a comparador'}
            aria-label="Comparar"
          >
            <Scale className="w-4 h-4" />
          </button>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] p-2.5 rounded-full bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-md shadow-lg transition-transform active:scale-95 flex items-center justify-center"
            aria-label="Cerrar detalles de propiedad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div ref={scrollContainerRef} className="overflow-y-auto overscroll-contain flex-1">
          {/* Gallery Viewport */}
          <div className="relative aspect-[16/10] sm:aspect-[16/9] bg-slate-900 overflow-hidden">
            {isPortraitImage && (
              <img
                src={gallery[safeImageIndex]}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none"
              />
            )}
            <img
              src={gallery[safeImageIndex]}
              alt={`${property.title} - Foto ${safeImageIndex + 1}`}
              decoding="async"
              onLoad={(e) => {
                setIsPortraitImage(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth);
              }}
              className={`relative z-[1] w-full h-full transition-all duration-300 ${
                isPortraitImage ? 'object-contain' : 'object-cover'
              }`}
            />

            {/* Gradient Scrim */}
            <div className="absolute inset-0 z-[2] bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

            {/* Operation, Type, Featured & Status Badges */}
            <div className="absolute top-4 left-4 right-36 z-10 flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1.5 text-xs font-extrabold rounded-xl uppercase tracking-wider shadow-md ${
                  property.operation === 'Venta' ? 'bg-[var(--azul)] text-white' : 'bg-[var(--verde)] text-white'
                }`}
              >
                {property.operation}
              </span>
              <span className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-white text-slate-900 shadow-md">
                {property.propertyType}
                {property.propertySubtype ? ` · ${property.propertySubtype}` : ''}
              </span>
              {property.featured && (
                <span className="px-3 py-1.5 text-xs font-extrabold rounded-xl bg-[var(--oro)] text-white shadow-md">
                  Destacada
                </span>
              )}
              {(property.condition === 'Remodelado' || property.tags?.includes('Remodelado')) && (
                <span className="px-3 py-1.5 text-xs font-extrabold rounded-xl bg-[var(--verde)] text-white shadow-md">
                  Remodelado
                </span>
              )}
              {property.status === 'reservada' && (
                <span className="px-3 py-1.5 text-xs font-extrabold rounded-xl bg-[var(--terracota)] text-white uppercase tracking-wide shadow-md">
                  Reservada
                </span>
              )}
              {property.status === 'vendida' && (
                <span className="px-3 py-1.5 text-xs font-extrabold rounded-xl bg-[var(--rojo)] text-white uppercase tracking-wide shadow-md">
                  Vendida
                </span>
              )}
            </div>

            {/* Gallery Navigation Arrows (if > 1 image) */}
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={handleNextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Counter */}
                <div className="absolute bottom-4 right-4 z-10 px-3 py-1 rounded-full bg-black/60 backdrop-blur-xs text-white text-xs font-medium">
                  {safeImageIndex + 1} / {gallery.length} fotos
                </div>
              </>
            )}

            {/* Location Title on Bottom Left of Image */}
            <div className="absolute bottom-4 left-4 right-28 z-10 text-white pointer-events-none">
              <div className="flex items-center gap-1.5 text-xs text-[var(--arena)] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--oro)] shrink-0" />
                <span className="truncate">{property.location}</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white drop-shadow-xs line-clamp-2">
                {property.title}
              </h2>
            </div>
          </div>

          {/* Thumbnails row (if multiple images) */}
          {gallery.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] overflow-x-auto">
              {gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`relative rounded-xl overflow-hidden shrink-0 w-16 h-12 border-2 transition-all ${
                    activeImageIndex === idx ? 'border-[var(--azul)] scale-105 shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`Miniatura ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Price Summary Bar */}
          <div className="px-5 sm:px-6 py-3.5 bg-white border-b border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                Precio de {property.operation}
              </span>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-xl sm:text-2xl font-extrabold text-[var(--azul)] tracking-tight tabular-nums">
                  {property.price}
                </span>
                {pricePerM2Label && (
                  <span className="text-xs sm:text-sm font-semibold text-slate-600 tabular-nums">
                    {pricePerM2Label}
                  </span>
                )}
                {property.negotiable && (
                  <span className="px-2 py-0.5 rounded-lg bg-[var(--verde-suave)] border border-[var(--verde)]/25 text-[var(--verde)] text-[11px] font-bold">
                    Precio negociable
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTogglePriceAlert()}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  priceAlertActive
                    ? 'bg-[var(--azul)] border-[var(--azul)] text-white hover:bg-[var(--azul-hover)]'
                    : 'bg-white border-[var(--arena-borde)] text-[var(--azul)] hover:border-[var(--azul)] hover:bg-[var(--arena-suave)]'
                }`}
                title={
                  !user
                    ? 'Regístrate o inicia sesión para recibir alertas si cambia el precio'
                    : priceAlertActive
                    ? 'Desactivar alerta de cambio de precio'
                    : 'Guardar en favoritos y activar alerta de cambio de precio'
                }
              >
                <Bell className={`w-3.5 h-3.5 shrink-0 ${priceAlertActive ? 'fill-current' : ''}`} />
                <span>{priceAlertActive ? 'Alerta de precio activa' : 'Alertarme si cambia el precio'}</span>
              </button>

              {property.mapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] text-xs font-bold border border-[var(--arena-borde)] hover:border-[var(--azul)] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[var(--terracota)] shrink-0" />
                  <span>Ver zona en Google Maps</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              )}

              {property.adjacentPropertyId &&
                onSelectProperty &&
                (() => {
                  const adjacentProp = properties.find((p) => p.id === property.adjacentPropertyId);
                  if (!adjacentProp) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => onSelectProperty(adjacentProp)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[var(--oro-suave)] hover:bg-[var(--oro)]/25 text-[var(--azul)] text-xs font-bold border border-[var(--oro)]/50 transition-colors cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-[var(--azul)] shrink-0" />
                      <span>Ver terreno colindante</span>
                    </button>
                  );
                })()}

              {property.videoOrTourUrl && (
                <a
                  href={property.videoOrTourUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[var(--arena-clara)] hover:bg-[var(--arena-suave)] text-[var(--azul)] text-xs font-bold border border-[var(--arena-borde)] transition-colors"
                >
                  <Video className="w-4 h-4 shrink-0" />
                  <span>Ver Video / Tour 360°</span>
                </a>
              )}
            </div>
          </div>

          {/* Key Specs Bar */}
          {(() => {
            const hasBothAreas = Boolean(property.landAreaM2 && property.builtAreaM2);
            const specCount =
              ((property.bedrooms ?? 0) > 0 ? 1 : 0) +
              ((property.bathrooms ?? 0) > 0 ? 1 : 0) +
              (hasBothAreas ? 2 : 1) +
              ((property.parkingSpaces ?? 0) > 0 ? 1 : 0) +
              ((property.storageUnits ?? 0) > 0 ? 1 : 0) +
              (property.floorLevel ? 1 : 0);
            const specsGridClass =
              specCount >= 6 ? 'sm:grid-cols-3' : specCount === 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4';
            return (
              <div
                className={`grid grid-cols-2 ${specsGridClass} gap-4 p-5 sm:p-6 bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] text-xs sm:text-sm`}
              >
                {(property.bedrooms ?? 0) > 0 && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Bed className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-slate-500 text-[11px] block">
                        {property.propertyType === 'Oficina' || property.propertyType === 'Local comercial'
                          ? 'Ambientes'
                          : 'Dormitorios'}
                      </span>
                      <strong className="text-slate-900 font-bold">{property.bedrooms}</strong>
                    </div>
                  </div>
                )}

                {(property.bathrooms ?? 0) > 0 && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Bath className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500 text-[11px] block">Baños</span>
                      {(property.halfBathrooms ?? 0) > 0 ? (
                        <>
                          <strong className="text-slate-900 font-bold block leading-tight">
                            {property.bathrooms} {property.bathrooms === 1 ? 'completo' : 'completos'}
                          </strong>
                          <span className="text-[11px] text-slate-500 block leading-tight">
                            y {property.halfBathrooms} {property.halfBathrooms === 1 ? 'medio baño' : 'medios baños'}
                          </span>
                        </>
                      ) : (
                        <strong className="text-slate-900 font-bold">
                          {property.bathrooms} {property.bathrooms === 1 ? 'baño' : 'baños'}
                        </strong>
                      )}
                    </div>
                  </div>
                )}

                {hasBothAreas ? (
                  <>
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                        <Maximize2 className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-slate-500 text-[11px] block">Terreno</span>
                        <strong className="text-slate-900 font-bold">
                          {property.landAreaM2!.toLocaleString('en-US')} m²
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-slate-500 text-[11px] block">
                          {property.pricePerM2Basis === 'built' ? 'Área construida' : 'Área techada'}
                        </span>
                        <strong className="text-slate-900 font-bold">
                          {property.builtAreaM2!.toLocaleString('en-US')} m²
                        </strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500 text-[11px] block">Área total</span>
                      <strong className="text-slate-900 font-bold block leading-tight">
                        {property.areaM2.toLocaleString('en-US')} m²
                      </strong>
                      {(property.terraceAreaM2 ?? 0) > 0 && (
                        <span className="text-[11px] text-slate-500 block leading-tight">
                          + {property.terraceAreaM2} m² terraza
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {(property.parkingSpaces ?? 0) > 0 && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Car className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500 text-[11px] block">
                        {property.parkingSpaces === 1 ? 'Cochera' : 'Cocheras'}
                      </span>
                      <strong className="text-slate-900 font-bold block leading-tight">
                        {property.parkingType
                          ? property.parkingSpaces
                          : `${property.parkingSpaces} ${property.parkingSpaces === 1 ? 'auto' : 'autos'}`}
                      </strong>
                      {property.parkingType && (
                        <span className="text-[11px] text-slate-500 block leading-tight truncate" title={property.parkingType}>
                          {property.parkingType}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {(property.storageUnits ?? 0) > 0 && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-slate-500 text-[11px] block">
                        {property.storageUnits === 1 ? 'Depósito' : 'Depósitos'}
                      </span>
                      <strong className="text-slate-900 font-bold">{property.storageUnits}</strong>
                    </div>
                  </div>
                )}

                {property.floorLevel && (
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0">
                      <Building className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-slate-500 text-[11px] block">Nivel / Piso</span>
                      <strong
                        className={`text-slate-900 font-bold block leading-tight ${
                          specCount >= 6 ? '' : 'truncate max-w-[120px]'
                        }`}
                        title={property.floorLevel}
                      >
                        {property.floorLevel}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Section Navigation Tabs */}
          <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-2 border-b border-[var(--arena-borde)] flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`px-3.5 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'info'
                  ? 'bg-[var(--azul)] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[var(--azul)] hover:bg-[var(--arena-clara)]'
              }`}
            >
              Descripción y Detalles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('amenities')}
              className={`px-3.5 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'amenities'
                  ? 'bg-[var(--azul)] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[var(--azul)] hover:bg-[var(--arena-clara)]'
              }`}
            >
              Equipamiento Cercano
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`px-3.5 sm:px-4 py-2 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'map'
                  ? 'bg-[var(--azul)] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[var(--azul)] hover:bg-[var(--arena-clara)]'
              }`}
            >
              Mapa y Ubicación
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-4 sm:p-6">
            {/* TAB 1: INFO & DESCRIPTION */}
            {activeTab === 'info' && (
              <div className="space-y-6 animate-in fade-in">
                {property.tags && property.tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {property.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          tag === 'Destacada' || tag === 'Penthouse'
                            ? 'bg-[var(--oro-suave)] border-[var(--oro)]/40 text-[var(--azul)]'
                            : tag === 'Precio negociable' || tag === 'Remodelado'
                            ? 'bg-[var(--verde-suave)] border-[var(--verde)]/30 text-[var(--verde)]'
                            : 'bg-[var(--arena-suave)] border-[var(--arena-borde)] text-[var(--azul)]'
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <h3 className="text-base font-bold text-[var(--azul)] mb-2">Sobre esta propiedad</h3>
                  <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                    {property.description}
                  </p>
                </div>

                {property.legalNotice && (
                  <div
                    role="note"
                    className="p-4 rounded-2xl bg-[var(--oro-suave)] border border-[var(--oro)]/45 flex items-start gap-3 text-xs sm:text-sm text-[var(--azul)] leading-relaxed"
                  >
                    <AlertTriangle className="w-4 h-4 text-[var(--terracota)] shrink-0 mt-0.5" />
                    <p>{property.legalNotice}</p>
                  </div>
                )}

                {property.distribution && property.distribution.length > 0 && (() => {
                  const parsedItems = property.distribution.map((item, idx) => {
                    const colonIdx = item.indexOf(':');
                    const heading = colonIdx > 0 ? item.slice(0, colonIdx).trim() : `Nivel ${idx + 1}`;
                    const detail = colonIdx > 0 ? item.slice(colonIdx + 1).trim() : item;
                    return { heading: colonIdx > 0 ? heading : null, label: heading, detail };
                  });

                  if (property.distributionMode === 'levels') {
                    const showAll = activeLevelIndex === -1;
                    const safeIdx = activeLevelIndex >= 0 && activeLevelIndex < parsedItems.length ? activeLevelIndex : 0;
                    const activeItem = parsedItems[safeIdx];
                    const formattedDetail = activeItem.detail
                      ? activeItem.detail.charAt(0).toUpperCase() + activeItem.detail.slice(1)
                      : '';
                    return (
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <h4 className="text-sm font-bold text-[var(--azul)] flex items-center gap-2">
                            <Layers className="w-4 h-4 text-[var(--oro)]" />
                            <span>Distribución por niveles</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => setActiveLevelIndex(showAll ? 0 : -1)}
                            className="text-xs font-semibold text-[var(--azul)] hover:text-[var(--terracota)] transition-colors cursor-pointer"
                          >
                            {showAll ? 'Ver por pestañas' : 'Ver todos los niveles'}
                          </button>
                        </div>

                        <div
                          className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-3"
                          role="tablist"
                          aria-label="Distribución por niveles"
                        >
                          {parsedItems.map((lvl, idx) => {
                            const isSelected = !showAll && safeIdx === idx;
                            return (
                              <button
                                key={`${lvl.label}-${idx}`}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                onClick={() => setActiveLevelIndex(idx)}
                                className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold border transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                                  isSelected
                                    ? 'bg-[var(--azul)] text-white border-[var(--azul)] shadow-xs'
                                    : 'bg-[var(--arena-clara)] text-[var(--azul)] border-[var(--arena-borde)] hover:border-[var(--azul)]/50 hover:bg-white'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            );
                          })}
                        </div>

                        {showAll ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {parsedItems.map((lvl, idx) => (
                              <div
                                key={`${lvl.label}-${idx}`}
                                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs sm:text-sm text-slate-700 leading-relaxed"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[var(--azul)] shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-[var(--azul)] block mb-0.5">{lvl.label}</strong>
                                  {lvl.detail.charAt(0).toUpperCase() + lvl.detail.slice(1)}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div
                            role="tabpanel"
                            className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex items-start gap-3 animate-in fade-in"
                          >
                            <div className="w-8 h-8 rounded-xl bg-white border border-[var(--arena-borde)] flex items-center justify-center text-[var(--azul)] shrink-0 mt-0.5">
                              <Layers className="w-4 h-4 text-[var(--oro)]" />
                            </div>
                            <div className="min-w-0">
                              <h5 className="text-xs sm:text-sm font-extrabold text-[var(--azul)] mb-1">
                                {activeItem.label}
                              </h5>
                              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                                {formattedDetail}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div>
                      <h4 className="text-sm font-bold text-[var(--azul)] mb-3 flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[var(--oro)]" />
                        <span>Distribución</span>
                      </h4>
                      <div className="space-y-2">
                        {parsedItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs sm:text-sm text-slate-700 leading-relaxed"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[var(--azul)] shrink-0 mt-0.5" />
                            <span>
                              {item.heading && <strong className="text-[var(--azul)]">{item.heading}: </strong>}
                              {item.detail}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {property.condoFeatures && property.condoFeatures.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-[var(--azul)] mb-3 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[var(--verde)]" />
                      <span>Características del condominio</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {property.condoFeatures.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs text-slate-700"
                        >
                          <ShieldCheck className="w-4 h-4 text-[var(--verde)] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {property.maintenanceEstimated && (
                  <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs text-slate-700 flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--azul)]">Mantenimiento estimado:</span>
                    <span className="font-bold text-slate-900 text-right">{property.maintenanceEstimated}</span>
                  </div>
                )}

                {/* Extended Technical & Operation Specs (when provided by Admin) */}
                {(() => {
                  const techItems: { label: string; value: string }[] = [];
                  if (property.builtAreaM2) {
                    techItems.push({
                      label: property.pricePerM2Basis === 'built' ? 'Área construida' : 'Área techada',
                      value: `${property.builtAreaM2.toLocaleString('en-US')} m²`,
                    });
                  }
                  if (property.landAreaM2) {
                    techItems.push({
                      label: 'Área de terreno',
                      value: `${property.landAreaM2.toLocaleString('en-US')} m²`,
                    });
                  }
                  if ((property.terraceAreaM2 ?? 0) > 0) {
                    techItems.push({ label: 'Terraza', value: `${property.terraceAreaM2} m²` });
                  }
                  if (property.frontageM || property.depthM) {
                    techItems.push({
                      label: 'Frente × Fondo',
                      value: `${property.frontageM || '—'} m × ${property.depthM || '—'} m`,
                    });
                  }
                  if ((property.parkingSpaces ?? 0) > 0) {
                    techItems.push({
                      label: 'Estacionamientos',
                      value: `${property.parkingSpaces}${
                        property.parkingType
                          ? ` (${property.parkingType})`
                          : ` ${property.parkingSpaces === 1 ? 'auto' : 'autos'}`
                      }`,
                    });
                  }
                  if ((property.storageUnits ?? 0) > 0) {
                    techItems.push({ label: 'Depósitos', value: String(property.storageUnits) });
                  }
                  if (property.antiquity) techItems.push({ label: 'Antigüedad', value: property.antiquity });
                  if (property.condition) techItems.push({ label: 'Estado', value: property.condition });
                  if (property.orientation) techItems.push({ label: 'Orientación', value: property.orientation });
                  if (property.furnished) techItems.push({ label: 'Amoblado', value: property.furnished });
                  if (property.petsAllowed) techItems.push({ label: 'Mascotas', value: property.petsAllowed });
                  if (property.zoning) techItems.push({ label: 'Zonificación', value: property.zoning });
                  if (property.legalStatus) techItems.push({ label: 'Situación legal', value: property.legalStatus });

                  if (property.operation === 'Venta' && property.saleDetails) {
                    if (property.saleDetails.deliveryStatus) {
                      techItems.push({ label: 'Entrega', value: property.saleDetails.deliveryStatus });
                    }
                    if (typeof property.saleDetails.financingEligible === 'boolean') {
                      techItems.push({
                        label: 'Crédito hipotecario',
                        value: property.saleDetails.financingEligible ? 'Sí, apto para bancos' : 'Compra directa / contado',
                      });
                    }
                    if (property.saleDetails.alcabalExempt) {
                      techItems.push({ label: 'Alcabala', value: 'Exonerado (Primera venta)' });
                    }
                    if (property.saleDetails.arbitriosApprox) {
                      techItems.push({ label: 'Arbitrios aprox.', value: property.saleDetails.arbitriosApprox });
                    }
                    if (property.saleDetails.predialApprox) {
                      techItems.push({ label: 'Impuesto predial', value: property.saleDetails.predialApprox });
                    }
                  }

                  if (property.operation === 'Alquiler' && property.rentalDetails) {
                    if (property.rentalDetails.guaranteeTerms) {
                      techItems.push({ label: 'Garantía y adelanto', value: property.rentalDetails.guaranteeTerms });
                    }
                    if (property.rentalDetails.minLeaseMonths) {
                      techItems.push({ label: 'Plazo mínimo', value: `${property.rentalDetails.minLeaseMonths} meses` });
                    }
                    if (property.rentalDetails.availabilityDate) {
                      techItems.push({ label: 'Disponibilidad', value: property.rentalDetails.availabilityDate });
                    }
                    if (property.rentalDetails.maintenanceIncludes) {
                      techItems.push({ label: 'Mantenimiento incluye', value: property.rentalDetails.maintenanceIncludes });
                    }
                    if (property.rentalDetails.utilitiesIncluded) {
                      techItems.push({ label: 'Servicios', value: property.rentalDetails.utilitiesIncluded });
                    }
                    if (property.rentalDetails.tenantProfile) {
                      techItems.push({ label: 'Uso / Perfil', value: property.rentalDetails.tenantProfile });
                    }
                    if (property.rentalDetails.facturable) {
                      techItems.push({ label: 'Facturación', value: property.rentalDetails.facturable });
                    }
                  }

                  if (techItems.length === 0) return null;

                  return (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-[var(--azul)] flex items-center gap-2">
                        <FileCheck2 className="w-4 h-4 text-[var(--oro)]" />
                        <span>Ficha técnica y condiciones de {property.operation.toLowerCase()}</span>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {techItems.map((item) => (
                          <div
                            key={item.label}
                            className="px-3.5 py-2.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex items-center justify-between gap-3 text-xs"
                          >
                            <span className="text-slate-500 font-medium shrink-0">{item.label}</span>
                            <span className="text-slate-900 font-bold text-right">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Features & Equipment List */}
                <div>
                  <h4 className="text-sm font-bold text-[var(--azul)] mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--oro)]" />
                    <span>Equipamiento y características destacadas</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {property.features.map((feature, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[var(--verde)] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Star Rating & Opinions Section */}
                <div className="pt-5 border-t border-[var(--arena-borde)] space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-sm font-bold text-[var(--azul)] flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[var(--oro)]" />
                      <span>Opiniones ({approvedComments.length})</span>
                    </h4>
                    {averageRating && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--oro-suave)] border border-[var(--oro)]/40 text-xs font-bold text-[var(--azul)]">
                        <Star className="w-3.5 h-3.5 fill-[var(--oro)] text-[var(--oro)]" />
                        <span>{averageRating} / 5</span>
                      </div>
                    )}
                  </div>

                  {commentSubmittedNotice && (
                    <div className="p-3 rounded-xl bg-[var(--verde-suave)] border border-[var(--verde)]/30 text-[var(--verde)] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                      <CheckCircle2 className="w-4 h-4 text-[var(--verde)] shrink-0" />
                      <span>{commentSubmittedNotice}</span>
                    </div>
                  )}

                  <form onSubmit={handleAddComment} className="space-y-3 bg-[var(--arena-clara)] p-4 rounded-2xl border border-[var(--arena-borde)]">
                    {/* Star Rating Picker */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[var(--azul)] block">
                          {selectedRating > 0 && user ? 'Tu calificación:' : 'Califica esta propiedad'}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {!user
                            ? 'Regístrate o inicia sesión para calificar con estrellas y opinar'
                            : hoverRating > 0
                            ? ratingLabels[hoverRating]
                            : selectedRating > 0
                            ? `${selectedRating} de 5 estrellas · ${ratingLabels[selectedRating]}`
                            : 'Toca las estrellas para dejar tu opinión'}
                        </span>
                      </div>

                      <div
                        className="flex items-center gap-1"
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
                                    'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión sobre esta propiedad.'
                                  );
                                  return;
                                }
                                setSelectedRating(starValue);
                              }}
                              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                              aria-label={`Calificar con ${starValue} ${starValue === 1 ? 'estrella' : 'estrellas'}`}
                            >
                              <Star
                                className={`w-6 h-6 transition-colors ${
                                  isActive
                                    ? 'fill-[var(--oro)] text-[var(--oro)] drop-shadow-2xs'
                                    : 'text-slate-300 hover:text-[var(--oro)]'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {!user && (
                      <div className="pt-2.5 border-t border-[var(--arena-borde)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-600">
                          <Lock className="w-3.5 h-3.5 text-[var(--azul)] shrink-0" />
                          <span>Solo usuarios registrados pueden calificar con estrellas y dejar comentarios.</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openAuthModal(
                              'register',
                              'Regístrate o inicia sesión para calificar con estrellas y publicar tu opinión sobre esta propiedad.'
                            )
                          }
                          className="px-4 py-2 min-h-[40px] rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
                        >
                          Registrarme / Iniciar sesión
                        </button>
                      </div>
                    )}

                    {/* Opinion Input Box (appears only for registered user after selecting stars) */}
                    {user && selectedRating > 0 && (
                      <div className="space-y-2.5 pt-2.5 border-t border-[var(--arena-borde)] animate-in fade-in slide-in-from-top-2 duration-200">
                        <div className="text-[11px] font-medium text-slate-500">
                          Opinando como <strong className="text-slate-800">{profile?.displayName || user.displayName || user.email}</strong>
                        </div>

                        <textarea
                          rows={2}
                          required
                          maxLength={280}
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Cuéntanos qué te parece esta propiedad..."
                          className="w-full px-3 py-2.5 rounded-xl bg-white border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)] focus:border-transparent resize-none"
                        />

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-400">{commentText.length}/280 caracteres</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRating(0);
                                setCommentText('');
                              }}
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-[var(--arena-suave)] transition-colors cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={submittingComment || !commentText.trim()}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Publicar opinión</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </form>

                  {comments.length > 0 ? (
                    <div className="space-y-2.5">
                      {comments.map((cmt) => {
                        const canDelete =
                          isAdmin ||
                          (user && (cmt.userId === user.uid || cmt.userId === auth.currentUser?.uid));
                        return (
                          <div
                            key={cmt.id}
                            className="p-3 rounded-xl bg-white border border-[var(--arena-borde)] flex items-start justify-between gap-2.5"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-[var(--azul-claro)] text-[var(--azul)] font-bold text-xs flex items-center justify-center shrink-0">
                                {cmt.authorName.charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-slate-900">{cmt.authorName}</span>
                                  {typeof cmt.rating === 'number' && cmt.rating > 0 && (
                                    <div className="flex items-center gap-0.5" aria-label={`${cmt.rating} de 5 estrellas`}>
                                      {[1, 2, 3, 4, 5].map((s) => (
                                        <Star
                                          key={s}
                                          className={`w-3 h-3 ${
                                            s <= (cmt.rating || 0)
                                              ? 'fill-[var(--oro)] text-[var(--oro)]'
                                              : 'text-slate-200'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  )}
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(cmt.createdAt).toLocaleDateString('es-PE', {
                                      day: 'numeric',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                  {cmt.status === 'pending' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--oro-suave)] border border-[var(--oro)]/40 text-[var(--azul)] text-[10px] font-bold">
                                      <Clock className="w-3 h-3 text-[var(--oro)]" />
                                      Pendiente de aprobación
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 mt-1 break-words leading-relaxed">
                                  {cmt.text}
                                </p>
                              </div>
                            </div>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(cmt)}
                                className="p-1 text-slate-400 hover:text-[var(--terracota)] rounded-md transition-colors shrink-0"
                                title="Eliminar opinión"
                                aria-label="Eliminar opinión"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">
                      Aún no hay opiniones. ¡Selecciona las estrellas para dejar la primera!
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: NEARBY AMENITIES (EQUIPAMIENTO CERCANO) */}
            {activeTab === 'amenities' && (
              <div className="space-y-6 animate-in fade-in">
                <div>
                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    Equipamiento y Servicios en la Zona
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Puntos de interés, comercios, colegios y áreas verdes en los alrededores de {property.district}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {property.nearbyAmenities.map((amenityGroup, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] shadow-2xs space-y-2.5"
                    >
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--azul)] flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 text-[var(--oro)]" />
                        <span>{amenityGroup.category}</span>
                      </h4>
                      <ul className="space-y-1.5">
                        {amenityGroup.items.map((item, itemIdx) => (
                          <li key={itemIdx} className="text-xs text-slate-700 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--terracota)]" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: INTERACTIVE MAP & EXACT LOCATION */}
            {activeTab === 'map' && (
              <div className="space-y-4 animate-in fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[var(--azul)]">
                      {property.approximateLocation ? 'Zona referencial en el mapa' : 'Ubicación en el mapa interactivo'}
                    </h3>
                    <p className="text-xs text-slate-500">{property.location}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-[var(--azul)] hover:bg-[var(--arena-suave)] text-xs font-semibold transition-colors shadow-2xs"
                    >
                      <span>{property.approximateLocation ? 'Ver zona en Google Maps' : 'Abrir en Google Maps'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                {/* Interactive Map Iframe (OpenStreetMap embed) */}
                <div className="relative w-full h-72 sm:h-84 rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100">
                  <iframe
                    title={`Mapa de ubicación para ${property.title}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    src={osmEmbedUrl}
                  />

                  {/* Floating Location / Coordinates indicator */}
                  <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-white text-[10px] font-mono text-slate-700 shadow-xs border border-slate-200">
                    {property.approximateLocation
                      ? `Zona referencial · ${property.district}, Lima (sin dirección exacta)`
                      : `Lat: ${property.coords.lat.toFixed(4)}, Lon: ${property.coords.lng.toFixed(4)}`}
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  {property.approximateLocation
                    ? 'Ubicación referencial del distrito. La dirección exacta se coordina directamente al agendar la visita.'
                    : 'Puedes interactuar con el mapa (hacer zoom, arrastrar) o abrir la ruta en tu aplicación de navegación preferida.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Modal Bottom Contact & Action Bar */}
        <div className="p-4 sm:p-5 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <AgentPortraitAvatar
              variant="avatar"
              className="w-10 h-10 rounded-full text-xs border border-[var(--oro)] shrink-0"
            />
            <div>
              <p className="text-xs font-bold text-[var(--azul)] leading-tight">Gonzalo Chocano</p>
              <p className="text-[11px] text-[var(--terracota)] font-semibold">Asesor Inmobiliario</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleOpenShareWindow}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border bg-white border-[var(--arena-borde)] hover:border-[var(--azul)] hover:bg-[var(--arena-suave)] text-[var(--azul)] text-xs sm:text-sm font-semibold transition-all shadow-2xs cursor-pointer"
              title="Compartir propiedad"
            >
              <Share2 className="w-4 h-4 text-[var(--azul)]" />
              <span>Compartir</span>
            </button>

            <a
              href={getWhatsAppPropertyUrl('visit')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logActivity({
                  eventType: 'whatsapp_click',
                  summary: `Clic en WhatsApp (Agendar visita) en "${property.title}"`,
                  propertyId: property.id,
                  propertyTitle: property.title,
                  section: 'Detalle de propiedad · Agendar Visita',
                })
              }
              className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-[var(--azul)] text-xs sm:text-sm font-semibold transition-all shadow-2xs"
            >
              <Calendar className="w-4 h-4 text-[var(--azul)]" />
              <span>Agendar Visita</span>
            </a>

            <a
              href={getWhatsAppPropertyUrl('consult')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                logActivity({
                  eventType: 'whatsapp_click',
                  summary: `Clic en WhatsApp (Consultar) en "${property.title}"`,
                  propertyId: property.id,
                  propertyTitle: property.title,
                  section: 'Detalle de propiedad · Consultar',
                })
              }
              className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4 fill-white/20" />
              <span>Consultar por WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Small Share Window Overlay */}
        {shareWindowOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShareWindowOpen(false);
            }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150"
              role="dialog"
              aria-modal="true"
              aria-label="Compartir propiedad"
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900">Compartir propiedad</h4>
                  <p className="text-[11px] text-slate-500 truncate">{property.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShareWindowOpen(false)}
                  className="p-1.5 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors shrink-0"
                  aria-label="Cerrar ventana para compartir"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-4 space-y-4">
                {copyFeedback && (
                  <div className="p-2.5 rounded-xl bg-[var(--verde-suave)] border border-[var(--verde)]/30 text-[var(--verde)] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                    <Check className="w-4 h-4 text-[var(--verde)] shrink-0" />
                    <span>{copyFeedback}</span>
                  </div>
                )}

                {/* Social Share Options */}
                <div className="grid grid-cols-2 gap-2.5">
                  {/* WhatsApp */}
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[var(--arena-borde)] hover:border-[var(--terracota)] hover:bg-[var(--terracota-suave)] transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[var(--terracota)] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <MessageCircle className="w-4 h-4 fill-white/20" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block">WhatsApp</span>
                      <span className="text-[10px] text-slate-400 block">Enviar mensaje</span>
                    </div>
                  </a>

                  {/* Instagram */}
                  <a
                    href="https://www.instagram.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      copyTextToClipboard(
                        `${shareText}\n${shareUrl}`,
                        'Link copiado para pegar en Instagram.'
                      )
                    }
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[var(--arena-borde)] hover:border-[var(--morado)]/40 hover:bg-[var(--morado-suave)] transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[var(--morado)] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-2.75a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block">Instagram</span>
                      <span className="text-[10px] text-slate-400 block">Copiar y abrir</span>
                    </div>
                  </a>

                  {/* TikTok */}
                  <a
                    href="https://www.tiktok.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      copyTextToClipboard(
                        `${shareText}\n${shareUrl}`,
                        'Link copiado para pegar en TikTok.'
                      )
                    }
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[var(--arena-borde)] hover:border-[var(--azul)] hover:bg-[var(--arena-clara)] transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[var(--azul)] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block">TikTok</span>
                      <span className="text-[10px] text-slate-400 block">Copiar y abrir</span>
                    </div>
                  </a>

                  {/* Gmail */}
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
                      shareTitle
                    )}&body=${encodeURIComponent(`${shareText}\n\nVer propiedad: ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[var(--arena-borde)] hover:border-[var(--terracota)] hover:bg-[var(--terracota-suave)] transition-all group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/25 flex items-center justify-center shrink-0 shadow-xs text-[var(--terracota)] font-extrabold text-xs">
                      @
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-slate-800 block">Correo</span>
                      <span className="text-[10px] text-slate-400 block">Enviar enlace</span>
                    </div>
                  </a>
                </div>

                {/* Copy Link Section */}
                <div className="pt-2 border-t border-[var(--arena-borde)]">
                  <label className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                    Copiar enlace directo
                  </label>
                  <div className="flex items-center gap-2 bg-[var(--arena-clara)] p-1.5 pl-3 rounded-xl border border-[var(--arena-borde)]">
                    <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="flex-1 bg-transparent text-[11px] text-slate-600 focus:outline-hidden truncate"
                      aria-label="Enlace de la propiedad"
                    />
                    <button
                      type="button"
                      onClick={() => copyTextToClipboard(shareUrl, '¡Link copiado al portapapeles!')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        shareCopied
                          ? 'bg-[var(--verde)] text-white'
                          : 'bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white'
                      }`}
                    >
                      {shareCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
