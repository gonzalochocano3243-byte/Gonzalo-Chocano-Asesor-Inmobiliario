import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Building2,
  Search,
  MessageSquareQuote,
  Bell,
  ShieldAlert,
  FolderOpen,
  LogOut,
  ArrowLeft,
  Download,
  RefreshCw,
  Clock,
  Heart,
  Eye,
  MessageCircle,
  ExternalLink,
  CheckCircle2,
  EyeOff,
  Trash2,
  Send,
  Plus,
  PlusCircle,
  Edit2,
  Menu,
  X,
  ChevronRight,
  MapPin,
  Star,
  AlertTriangle,
  FileText,
  Calculator,
  BookOpen,
  UserPlus,
  LogIn,
} from 'lucide-react';
import {
  collection,
  collectionGroup,
  doc,
  getDocs,
  updateDoc,
  deleteDoc,
  setDoc,
  writeBatch,
  query,
  where,
  DocumentReference,
} from 'firebase/firestore';
import { db, auth } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import {
  UserProfile,
  UserActivityItem,
  PropertySearchRecord,
  FavoriteItem,
  SavedSearchItem,
  OpinionModerationStatus,
  ActivityEventType,
} from '../../types/auth';
import { Property } from '../../data/siteData';
import { AgentBrandLogo } from '../AgentBrandLogo';
import { PropertyPublisherForm } from './PropertyPublisherForm';

type AdminSection =
  | 'resumen'
  | 'usuarios'
  | 'propiedades'
  | 'publicar'
  | 'busquedas'
  | 'opiniones'
  | 'alertas'
  | 'privacidad'
  | 'autorizaciones';

interface AdminFavoriteRecord extends FavoriteItem {
  userId: string;
}

interface AdminSavedSearchRecord extends SavedSearchItem {
  userId: string;
}

interface AdminOpinionRecord {
  id: string;
  source: 'property' | 'agent';
  propertyId?: string;
  propertyTitle?: string;
  operation?: string;
  userId: string;
  authorName: string;
  rating: number;
  text: string;
  status: OpinionModerationStatus;
  createdAt: string;
  docRef: DocumentReference;
}

interface AuthorizationRecord {
  id: string;
  kind: 'sell' | 'rental';
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  propertyType?: string;
  apartmentSubtype?: string;
  location: string;
  currency: 'USD' | 'PEN';
  estimatedPrice?: number;
  monthlyRent?: number;
  maintenanceCurrency?: 'PEN' | 'USD';
  maintenanceFee?: number;
  maintenanceIncludes?: string;
  floorNumber?: string;
  bedrooms?: string;
  bathrooms?: string;
  parkingSpots?: string;
  furnishedStatus?: string;
  petsAllowed?: string;
  exclusivityType: 'exclusiva' | 'simple';
  notes: string;
  status: 'pending' | 'reviewing' | 'approved';
  fileCount: number;
  fileNames: string;
  createdAt: string;
}

interface AuthFileRecord {
  id: string;
  category: 'hr_pu' | 'copia_literal' | 'dni_ce' | 'autorizacion' | 'fotos';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

interface AdminDashboardPageProps {
  onExitAdmin: () => void;
  initialSection?: AdminSection;
}

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

function formatDatePe(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTimePe(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '1s';
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function buildWhatsAppHref(phone?: string, name?: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return null;
  if (digits.length === 9 && digits.startsWith('9')) {
    digits = `51${digits}`;
  }
  const msg = `Hola${name ? ` ${name.split(' ')[0]}` : ''}, te saluda Gonzalo Chocano, Asesor Inmobiliario.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

function csvEscape(val: string | number | boolean | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  onExitAdmin,
  initialSection = 'resumen',
}) => {
  const {
    isAdmin,
    user,
    logout,
    properties,
    updateProperty,
    deleteProperty,
  } = useAuth();

  // Navigation & mobile drawer
  const [activeSection, setActiveSection] = useState<AdminSection>(initialSection);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  // Selected user for detail drill-down
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetailTab, setUserDetailTab] = useState<'timeline' | 'favorites' | 'searches' | 'opinions'>('timeline');

  // Data loading states
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Admin datasets from Firestore
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [activities, setActivities] = useState<UserActivityItem[]>([]);
  const [propertySearches, setPropertySearches] = useState<PropertySearchRecord[]>([]);
  const [allFavorites, setAllFavorites] = useState<AdminFavoriteRecord[]>([]);
  const [allSavedSearches, setAllSavedSearches] = useState<AdminSavedSearchRecord[]>([]);
  const [opinions, setOpinions] = useState<AdminOpinionRecord[]>([]);
  const [authorizations, setAuthorizations] = useState<AuthorizationRecord[]>([]);
  const [authFilesMap, setAuthFilesMap] = useState<Record<string, AuthFileRecord[]>>({});
  const [loadingFilesFor, setLoadingFilesFor] = useState<string | null>(null);

  // Filters: Resumen chart range
  const [chartDays, setChartDays] = useState<14 | 30>(30);
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);

  // Filters: Users
  const [userSearch, setUserSearch] = useState('');
  const [userDateFilter, setUserDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [userActivityFilter, setUserActivityFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [userAlertFilter, setUserAlertFilter] = useState<'all' | 'with_alerts'>('all');

  // Properties tab states
  const [propSubView, setPropSubView] = useState<'rankings' | 'catalog' | 'form'>('rankings');
  const [expandedFavPropId, setExpandedFavPropId] = useState<string | null>(null);
  const [inlinePricePropId, setInlinePricePropId] = useState<string | null>(null);
  const [inlinePriceValue, setInlinePriceValue] = useState('');
  const [editingProp, setEditingProp] = useState<Property | null>(null);
  const [publishFormKey, setPublishFormKey] = useState(0);

  // Searches filter
  const [searchDemandQuery, setSearchDemandQuery] = useState('');
  const [searchDemandOp, setSearchDemandOp] = useState<'all' | 'Comprar' | 'Alquilar'>('all');

  // Opinions filter
  const [opinionStatusFilter, setOpinionStatusFilter] = useState<'pending' | 'approved' | 'hidden' | 'all'>('pending');
  const [opinionSourceFilter, setOpinionSourceFilter] = useState<'all' | 'property' | 'agent'>('all');

  // Alerts & Notifications composer
  const [notifTargetUid, setNotifTargetUid] = useState<string>('ALL');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Privacy ARCO delete tool
  const [privacySearch, setPrivacySearch] = useState('');
  const [privacyTargetUid, setPrivacyTargetUid] = useState<string>('');
  const [privacyConfirmText, setPrivacyConfirmText] = useState('');
  const [deletingUserData, setDeletingUserData] = useState(false);

  // 15-minute inactivity auto-logout timer
  const lastActivityTsRef = useRef<number>(Date.now());
  const [minutesRemaining, setMinutesRemaining] = useState<number>(15);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  // Enforce 15 minutes inactivity auto-logout
  useEffect(() => {
    if (!isAdmin) return;
    lastActivityTsRef.current = Date.now();
    setMinutesRemaining(15);

    const markActive = () => {
      lastActivityTsRef.current = Date.now();
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    const intervalId = setInterval(() => {
      const elapsed = Date.now() - lastActivityTsRef.current;
      const remainingMs = Math.max(0, INACTIVITY_TIMEOUT_MS - elapsed);
      setMinutesRemaining(Math.max(1, Math.ceil(remainingMs / 60000)));
      if (elapsed >= INACTIVITY_TIMEOUT_MS) {
        clearInterval(intervalId);
        void logout().finally(() => {
          onExitAdmin();
        });
      }
    }, 15000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      clearInterval(intervalId);
    };
  }, [isAdmin, logout, onExitAdmin]);

  // Fetch all private admin data from Firestore
  const fetchAllAdminData = useCallback(async () => {
    if (!isAdmin || !auth.currentUser?.emailVerified) return;
    setIsLoadingData(true);
    setLoadError(null);

    try {
      const [
        usersSnap,
        activitySnap,
        searchesSnap,
        favsSnap,
        savedSearchesSnap,
        commentsSnap,
        reviewsSnap,
        sellAuthSnap,
        rentalAuthSnap,
      ] = await Promise.all([
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'userActivity')),
        getDocs(collection(db, 'propertySearches')),
        getDocs(collectionGroup(db, 'favorites')),
        getDocs(collectionGroup(db, 'savedSearches')),
        getDocs(collectionGroup(db, 'comments')),
        getDocs(collection(db, 'agentReviews')),
        getDocs(collection(db, 'sellAuthorizations')),
        getDocs(collection(db, 'rentalAuthorizations')),
      ]);

      // Users
      const loadedUsers: UserProfile[] = [];
      usersSnap.forEach((d) => {
        loadedUsers.push({ ...(d.data() as UserProfile), uid: d.id });
      });
      loadedUsers.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setUsersList(loadedUsers);

      // Activities
      const loadedActs: UserActivityItem[] = [];
      activitySnap.forEach((d) => {
        loadedActs.push({ id: d.id, ...(d.data() as Omit<UserActivityItem, 'id'>) });
      });
      loadedActs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setActivities(loadedActs);

      // Property Searches
      const loadedSearches: PropertySearchRecord[] = [];
      searchesSnap.forEach((d) => {
        loadedSearches.push({ id: d.id, ...(d.data() as Omit<PropertySearchRecord, 'id'>) });
      });
      loadedSearches.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setPropertySearches(loadedSearches);

      // Favorites (across all users via collectionGroup)
      const loadedFavs: AdminFavoriteRecord[] = [];
      favsSnap.forEach((d) => {
        const ownerUid = d.ref.parent.parent?.id;
        if (ownerUid) {
          loadedFavs.push({
            userId: ownerUid,
            ...(d.data() as FavoriteItem),
            propertyId: (d.data() as FavoriteItem).propertyId || d.id,
          });
        }
      });
      setAllFavorites(loadedFavs);

      // Saved Searches (across all users)
      const loadedSaved: AdminSavedSearchRecord[] = [];
      savedSearchesSnap.forEach((d) => {
        const ownerUid = d.ref.parent.parent?.id;
        if (ownerUid) {
          loadedSaved.push({
            userId: ownerUid,
            ...(d.data() as SavedSearchItem),
            id: d.id,
          });
        }
      });
      loadedSaved.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setAllSavedSearches(loadedSaved);

      // Opinions (Property Comments + Agent Reviews) + silent backfill for legacy docs lacking status
      const loadedOpinions: AdminOpinionRecord[] = [];
      const legacyBackfillRefs: DocumentReference[] = [];

      commentsSnap.forEach((d) => {
        const data = d.data() as {
          userId: string;
          authorName: string;
          rating?: number;
          text: string;
          status?: OpinionModerationStatus;
          propertyTitle?: string;
          createdAt: string;
        };
        const propId = d.ref.parent.parent?.id || '';
        const resolvedStatus: OpinionModerationStatus = data.status || 'approved';
        if (!data.status) legacyBackfillRefs.push(d.ref);

        loadedOpinions.push({
          id: d.id,
          source: 'property',
          propertyId: propId,
          propertyTitle: data.propertyTitle,
          userId: data.userId,
          authorName: data.authorName || 'Usuario',
          rating: data.rating || 5,
          text: data.text,
          status: resolvedStatus,
          createdAt: data.createdAt,
          docRef: d.ref,
        });
      });

      reviewsSnap.forEach((d) => {
        const data = d.data() as {
          userId: string;
          authorName: string;
          operation: string;
          rating: number;
          text: string;
          status?: OpinionModerationStatus;
          createdAt: string;
        };
        const resolvedStatus: OpinionModerationStatus = data.status || 'approved';
        if (!data.status) legacyBackfillRefs.push(d.ref);

        loadedOpinions.push({
          id: d.id,
          source: 'agent',
          operation: data.operation,
          userId: data.userId,
          authorName: data.authorName || 'Cliente',
          rating: data.rating || 5,
          text: data.text,
          status: resolvedStatus,
          createdAt: data.createdAt,
          docRef: d.ref,
        });
      });

      loadedOpinions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setOpinions(loadedOpinions);

      if (legacyBackfillRefs.length > 0) {
        void Promise.all(
          legacyBackfillRefs.map((ref) => updateDoc(ref, { status: 'approved' }).catch(() => {}))
        );
      }

      // Authorizations (Sell + Rental)
      const loadedAuths: AuthorizationRecord[] = [];
      sellAuthSnap.forEach((d) => {
        loadedAuths.push({
          id: d.id,
          kind: 'sell',
          ...(d.data() as Omit<AuthorizationRecord, 'id' | 'kind'>),
        });
      });
      rentalAuthSnap.forEach((d) => {
        loadedAuths.push({
          id: d.id,
          kind: 'rental',
          ...(d.data() as Omit<AuthorizationRecord, 'id' | 'kind'>),
        });
      });
      loadedAuths.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setAuthorizations(loadedAuths);
    } catch (err: any) {
      console.error('Error cargando analítica del panel:', err);
      setLoadError(
        'No se pudieron cargar todos los datos desde Firestore. Verifica que iniciaste sesión con Google usando gonzalochocano3243@gmail.com y que las reglas de Firestore estén publicadas.'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void fetchAllAdminData();
  }, [fetchAllAdminData]);

  // Derived lookups
  const usersMap = useMemo(() => {
    const m = new Map<string, UserProfile>();
    usersList.forEach((u) => m.set(u.uid, u));
    return m;
  }, [usersList]);

  const propertiesMap = useMemo(() => {
    const m = new Map<string, Property>();
    properties.forEach((p) => m.set(p.id, p));
    return m;
  }, [properties]);

  const favoritesByUser = useMemo(() => {
    const m = new Map<string, AdminFavoriteRecord[]>();
    allFavorites.forEach((f) => {
      const list = m.get(f.userId) || [];
      list.push(f);
      m.set(f.userId, list);
    });
    return m;
  }, [allFavorites]);

  const favoritesByProperty = useMemo(() => {
    const m = new Map<string, AdminFavoriteRecord[]>();
    allFavorites.forEach((f) => {
      const list = m.get(f.propertyId) || [];
      list.push(f);
      m.set(f.propertyId, list);
    });
    return m;
  }, [allFavorites]);

  const activitiesByUser = useMemo(() => {
    const m = new Map<string, UserActivityItem[]>();
    activities.forEach((a) => {
      const list = m.get(a.userId) || [];
      list.push(a);
      m.set(a.userId, list);
    });
    return m;
  }, [activities]);

  // KPIs
  const kpis = useMemo(() => {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const monthAgo = now - 30 * 24 * 60 * 60 * 1000;

    const newWeek = usersList.filter((u) => new Date(u.createdAt).getTime() >= weekAgo).length;
    const newMonth = usersList.filter((u) => new Date(u.createdAt).getTime() >= monthAgo).length;

    const activeUserIds7d = new Set<string>();
    activities.forEach((a) => {
      if (new Date(a.createdAt).getTime() >= weekAgo) activeUserIds7d.add(a.userId);
    });

    const whatsappClicks = activities.filter((a) => a.eventType === 'whatsapp_click').length;
    const pendingOpinions = opinions.filter((o) => o.status === 'pending').length;
    const activeAlertsCount = allFavorites.filter((f) => f.priceAlert).length;

    return {
      totalUsers: usersList.length,
      newWeek,
      newMonth,
      activeUsers7d: activeUserIds7d.size,
      totalFavorites: allFavorites.length,
      totalSearches: propertySearches.length,
      whatsappClicks,
      pendingOpinions,
      activeAlertsCount,
    };
  }, [usersList, activities, opinions, allFavorites, propertySearches]);

  // Chart: Registrations over last N days
  const registrationSeries = useMemo(() => {
    const days: { key: string; label: string; fullDate: string; count: number }[] = [];
    const counts = new Map<string, number>();

    usersList.forEach((u) => {
      if (!u.createdAt) return;
      const d = new Date(u.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    for (let i = chartDays - 1; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      days.push({
        key,
        label: d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }),
        fullDate: d.toLocaleDateString('es-PE', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
        }),
        count: counts.get(key) || 0,
      });
    }
    return days;
  }, [usersList, chartDays]);

  // Event type breakdown for Resumen
  const eventBreakdown = useMemo(() => {
    const counts: Record<ActivityEventType, number> = {
      register: 0,
      login: 0,
      property_view: 0,
      favorite_add: 0,
      favorite_remove: 0,
      price_alert_on: 0,
      price_alert_off: 0,
      property_search: 0,
      saved_search: 0,
      whatsapp_click: 0,
      opinion_submitted: 0,
      mortgage_calc: 0,
      article_read: 0,
    };
    activities.forEach((a) => {
      if (counts[a.eventType] !== undefined) counts[a.eventType] += 1;
    });
    const labels: { key: ActivityEventType; label: string; count: number }[] = [
      { key: 'property_view', label: 'Propiedades vistas', count: counts.property_view },
      { key: 'favorite_add', label: 'Favoritos agregados', count: counts.favorite_add },
      { key: 'whatsapp_click', label: 'Clics a WhatsApp', count: counts.whatsapp_click },
      { key: 'property_search', label: 'Búsquedas enviadas', count: counts.property_search },
      { key: 'mortgage_calc', label: 'Calculadora hipotecaria', count: counts.mortgage_calc },
      { key: 'article_read', label: 'Artículos leídos', count: counts.article_read },
      { key: 'opinion_submitted', label: 'Opiniones enviadas', count: counts.opinion_submitted },
      { key: 'login', label: 'Inicios de sesión', count: counts.login },
    ];
    return labels.sort((a, b) => b.count - a.count);
  }, [activities]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const now = Date.now();

    return usersList.filter((u) => {
      if (q) {
        const match =
          u.displayName?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.phone?.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (userDateFilter !== 'all') {
        const createdTs = new Date(u.createdAt).getTime();
        if (userDateFilter === 'today') {
          const todayStart = new Date();
          todayStart.setHours(0, 0, 0, 0);
          if (createdTs < todayStart.getTime()) return false;
        } else if (userDateFilter === '7d') {
          if (createdTs < now - 7 * 24 * 60 * 60 * 1000) return false;
        } else if (userDateFilter === '30d') {
          if (createdTs < now - 30 * 24 * 60 * 60 * 1000) return false;
        }
      }

      const userActs = activitiesByUser.get(u.uid) || [];
      if (userActivityFilter === 'active' && userActs.length === 0) return false;
      if (userActivityFilter === 'inactive' && userActs.length > 0) return false;

      const userFavs = favoritesByUser.get(u.uid) || [];
      const hasAlerts = userFavs.some((f) => f.priceAlert);
      if (userAlertFilter === 'with_alerts' && !hasAlerts) return false;

      return true;
    });
  }, [
    usersList,
    userSearch,
    userDateFilter,
    userActivityFilter,
    userAlertFilter,
    activitiesByUser,
    favoritesByUser,
  ]);

  const handleExportUsersCsv = () => {
    const headers = [
      'Nombre',
      'Correo',
      'Telefono',
      'Rol',
      'FechaRegistro',
      'UltimoAcceso',
      'Favoritos',
      'AlertasActivas',
      'Interacciones',
    ];
    const rows = filteredUsers.map((u) => {
      const uFavs = favoritesByUser.get(u.uid) || [];
      const uAlerts = uFavs.filter((f) => f.priceAlert).length;
      const uActs = activitiesByUser.get(u.uid) || [];
      return [
        csvEscape(u.displayName),
        csvEscape(u.email),
        csvEscape(u.phone || ''),
        csvEscape(u.role),
        csvEscape(formatDateTimePe(u.createdAt)),
        csvEscape(formatDateTimePe(u.lastLoginAt || u.createdAt)),
        csvEscape(uFavs.length),
        csvEscape(uAlerts),
        csvEscape(uActs.length),
      ].join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `usuarios_gonzalo_chocano_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`CSV exportado (${filteredUsers.length} usuarios).`);
  };

  // Property rankings
  const propertyAnalytics = useMemo(() => {
    const viewMap = new Map<string, { views: number; totalSeconds: number }>();
    activities.forEach((a) => {
      if (a.eventType === 'property_view' && a.propertyId) {
        const prev = viewMap.get(a.propertyId) || { views: 0, totalSeconds: 0 };
        prev.views += 1;
        prev.totalSeconds += a.durationSeconds || 0;
        viewMap.set(a.propertyId, prev);
      }
    });

    const rows = properties.map((prop) => {
      const viewStats = viewMap.get(prop.id) || { views: 0, totalSeconds: 0 };
      const favRecords = favoritesByProperty.get(prop.id) || [];
      return {
        property: prop,
        views: viewStats.views,
        avgSeconds: viewStats.views > 0 ? Math.round(viewStats.totalSeconds / viewStats.views) : 0,
        favRecords,
        favCount: favRecords.length,
        alertsCount: favRecords.filter((f) => f.priceAlert).length,
      };
    });

    const topViewed = [...rows].sort((a, b) => b.views - a.views);
    const topFavorited = [...rows].sort((a, b) => b.favCount - a.favCount);

    return { rows, topViewed, topFavorited };
  }, [properties, activities, favoritesByProperty]);

  // Demand searches breakdown
  const searchAnalytics = useMemo(() => {
    const zoneCounts = new Map<string, number>();
    const typeCounts = new Map<string, number>();
    const opCounts = { Comprar: 0, Alquilar: 0 };

    propertySearches.forEach((s) => {
      const cleanZone = (s.zone || 'Lima').split(',')[0].trim() || 'Lima';
      zoneCounts.set(cleanZone, (zoneCounts.get(cleanZone) || 0) + 1);
      typeCounts.set(s.propertyType, (typeCounts.get(s.propertyType) || 0) + 1);
      if (s.operation === 'Comprar' || s.operation === 'Venta') opCounts.Comprar += 1;
      else opCounts.Alquilar += 1;
    });

    const topZones = Array.from(zoneCounts.entries())
      .map(([zone, count]) => ({ zone, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topTypes = Array.from(typeCounts.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

    const q = searchDemandQuery.trim().toLowerCase();
    const filtered = propertySearches.filter((s) => {
      if (searchDemandOp !== 'all') {
        const isBuy = s.operation === 'Comprar' || s.operation === 'Venta';
        if (searchDemandOp === 'Comprar' && !isBuy) return false;
        if (searchDemandOp === 'Alquilar' && isBuy) return false;
      }
      if (q) {
        return (
          s.zone?.toLowerCase().includes(q) ||
          s.propertyType?.toLowerCase().includes(q) ||
          s.userName?.toLowerCase().includes(q) ||
          s.budgetRange?.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return { topZones, topTypes, opCounts, filtered };
  }, [propertySearches, searchDemandQuery, searchDemandOp]);

  // Inline property price update with automatic in-site notifications
  const handleSaveInlinePrice = async (prop: Property) => {
    const trimmed = inlinePriceValue.trim();
    if (!trimmed) return;
    const digits = trimmed.replace(/[^0-9]/g, '');
    const parsedNumeric = digits ? parseInt(digits, 10) : prop.numericPrice;
    const parsedCurrency: 'USD' | 'PEN' =
      trimmed.includes('S/') || trimmed.toUpperCase().includes('PEN') ? 'PEN' : 'USD';
    try {
      const notifiedCount = await updateProperty({
        ...prop,
        price: trimmed,
        numericPrice: parsedNumeric,
        currency: parsedCurrency,
      });
      setInlinePricePropId(null);
      setInlinePriceValue('');
      showToast(
        notifiedCount > 0
          ? `Precio actualizado a ${trimmed}. Se enviaron ${notifiedCount} alertas automáticas dentro del sitio.`
          : `Precio actualizado a ${trimmed} (sin usuarios con alerta activa en esta propiedad).`
      );
    } catch {
      showToast('No se pudo actualizar el precio.', 'error');
    }
  };

  const handleUpdatePropertyStatus = async (
    prop: Property,
    nextStatus: 'disponible' | 'reservada' | 'vendida'
  ) => {
    try {
      await updateProperty({ ...prop, status: nextStatus });
      const label =
        nextStatus === 'disponible'
          ? 'Disponible'
          : nextStatus === 'reservada'
          ? 'Reservada'
          : 'Vendida';
      showToast(`Estado actualizado a ${label}.`);
    } catch {
      showToast('No se pudo actualizar el estado de la propiedad.', 'error');
    }
  };

  // Property full Create / Edit handlers
  const handleStartCreateProp = () => {
    setEditingProp(null);
    setPublishFormKey((k) => k + 1);
    setActiveSection('publicar');
  };

  const handleStartEditProp = (prop: Property) => {
    setEditingProp(prop);
    setPublishFormKey((k) => k + 1);
    setPropSubView('form');
  };

  // Opinion Moderation handlers
  const handleSetOpinionStatus = async (op: AdminOpinionRecord, nextStatus: OpinionModerationStatus) => {
    try {
      await updateDoc(op.docRef, { status: nextStatus });
      setOpinions((prev) =>
        prev.map((item) => (item.id === op.id && item.source === op.source ? { ...item, status: nextStatus } : item))
      );
      showToast(
        nextStatus === 'approved'
          ? 'Opinión aprobada y visible públicamente.'
          : nextStatus === 'hidden'
          ? 'Opinión ocultada del sitio público.'
          : 'Opinión movida a pendientes.'
      );
    } catch {
      showToast('No se pudo actualizar el estado de la opinión.', 'error');
    }
  };

  const handleDeleteOpinion = async (op: AdminOpinionRecord) => {
    try {
      await deleteDoc(op.docRef);
      setOpinions((prev) => prev.filter((item) => !(item.id === op.id && item.source === op.source)));
      showToast('Opinión eliminada permanentemente.');
    } catch {
      showToast('No se pudo eliminar la opinión.', 'error');
    }
  };

  // Manual In-Site Notification Broadcast
  const handleSendManualNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = notifTitle.trim().slice(0, 150);
    const message = notifMessage.trim().slice(0, 500);
    if (!title || !message) return;

    const recipients =
      notifTargetUid === 'ALL'
        ? usersList.map((u) => u.uid)
        : usersList.some((u) => u.uid === notifTargetUid)
        ? [notifTargetUid]
        : [];

    if (recipients.length === 0) {
      showToast('No hay destinatarios válidos.', 'error');
      return;
    }

    setSendingNotif(true);
    try {
      const nowIso = new Date().toISOString();
      const batch = writeBatch(db);
      recipients.forEach((uid, idx) => {
        const nid = `notif_admin_${Date.now()}_${idx}`;
        const nRef = doc(db, 'users', uid, 'notifications', nid);
        batch.set(nRef, {
          id: nid,
          type: 'system',
          title,
          message,
          read: false,
          createdAt: nowIso,
        });
      });
      await batch.commit();
      setNotifTitle('');
      setNotifMessage('');
      showToast(
        notifTargetUid === 'ALL'
          ? `Aviso enviado a ${recipients.length} usuarios dentro del sitio.`
          : 'Aviso enviado al usuario dentro del sitio.'
      );
    } catch {
      showToast('Error enviando notificación manual.', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  // ARCO Privacy Deletion for a user
  const handleDeleteAllUserData = async () => {
    if (!privacyTargetUid || privacyConfirmText.trim().toUpperCase() !== 'ELIMINAR') return;
    if (privacyTargetUid === user?.uid) {
      showToast('No puedes eliminar tu propia cuenta de administrador desde aquí.', 'error');
      return;
    }

    setDeletingUserData(true);
    try {
      const [favs, searches, notifs, acts, pSearches, reviews, propComments] = await Promise.all([
        getDocs(collection(db, 'users', privacyTargetUid, 'favorites')),
        getDocs(collection(db, 'users', privacyTargetUid, 'savedSearches')),
        getDocs(collection(db, 'users', privacyTargetUid, 'notifications')),
        getDocs(query(collection(db, 'userActivity'), where('userId', '==', privacyTargetUid))),
        getDocs(query(collection(db, 'propertySearches'), where('userId', '==', privacyTargetUid))),
        getDocs(query(collection(db, 'agentReviews'), where('userId', '==', privacyTargetUid))),
        getDocs(query(collectionGroup(db, 'comments'), where('userId', '==', privacyTargetUid))).catch(() => null),
      ]);

      const propCommentRefs = propComments
        ? propComments.docs.map((d) => d.ref)
        : opinions
            .filter((o) => o.userId === privacyTargetUid && o.source === 'property')
            .map((o) => o.docRef);

      const refsToDelete: DocumentReference[] = [
        ...favs.docs.map((d) => d.ref),
        ...searches.docs.map((d) => d.ref),
        ...notifs.docs.map((d) => d.ref),
        ...acts.docs.map((d) => d.ref),
        ...pSearches.docs.map((d) => d.ref),
        ...reviews.docs.map((d) => d.ref),
        ...propCommentRefs,
        doc(db, 'users', privacyTargetUid),
      ];

      // Firestore batch limit is 500 operations
      for (let i = 0; i < refsToDelete.length; i += 450) {
        const chunk = refsToDelete.slice(i, i + 450);
        const batch = writeBatch(db);
        chunk.forEach((ref) => batch.delete(ref));
        await batch.commit();
      }

      setUsersList((prev) => prev.filter((u) => u.uid !== privacyTargetUid));
      setActivities((prev) => prev.filter((a) => a.userId !== privacyTargetUid));
      setPropertySearches((prev) => prev.filter((s) => s.userId !== privacyTargetUid));
      setAllFavorites((prev) => prev.filter((f) => f.userId !== privacyTargetUid));
      setAllSavedSearches((prev) => prev.filter((s) => s.userId !== privacyTargetUid));
      setOpinions((prev) => prev.filter((o) => o.userId !== privacyTargetUid));

      setPrivacyTargetUid('');
      setPrivacyConfirmText('');
      showToast(`Se eliminaron ${refsToDelete.length} registros de datos personales en Firestore.`);
    } catch (err) {
      console.error('Error eliminando datos del usuario:', err);
      showToast('Error al eliminar los datos del usuario en Firestore.', 'error');
    } finally {
      setDeletingUserData(false);
    }
  };

  // Authorizations handlers (preserved from AdminPanelModal)
  const handleLoadAuthFiles = async (item: AuthorizationRecord) => {
    if (authFilesMap[item.id]) return;
    setLoadingFilesFor(item.id);
    const colName = item.kind === 'rental' ? 'rentalAuthorizations' : 'sellAuthorizations';
    try {
      const filesSnap = await getDocs(collection(db, colName, item.id, 'files'));
      const list: AuthFileRecord[] = [];
      filesSnap.forEach((d) => {
        list.push({ id: d.id, ...(d.data() as Omit<AuthFileRecord, 'id'>) });
      });
      setAuthFilesMap((prev) => ({ ...prev, [item.id]: list }));
    } catch {
      setAuthFilesMap((prev) => ({ ...prev, [item.id]: [] }));
    } finally {
      setLoadingFilesFor(null);
    }
  };

  const handleUpdateAuthStatus = async (
    item: AuthorizationRecord,
    newStatus: 'pending' | 'reviewing' | 'approved'
  ) => {
    setAuthorizations((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, status: newStatus } : a))
    );
    const colName = item.kind === 'rental' ? 'rentalAuthorizations' : 'sellAuthorizations';
    try {
      await updateDoc(doc(db, colName, item.id), { status: newStatus });
      showToast('Estado de autorización actualizado.');
    } catch {
      showToast('Error actualizando autorización.', 'error');
    }
  };

  if (
    !isAdmin ||
    !auth.currentUser?.emailVerified ||
    auth.currentUser?.email?.toLowerCase() !== 'gonzalochocano3243@gmail.com'
  ) {
    return null;
  }

  const navItems: { id: AdminSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'resumen', label: 'Resumen', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'publicar', label: 'Publicar propiedad', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'propiedades', label: 'Propiedades', icon: <Building2 className="w-4 h-4" />, badge: properties.length },
    { id: 'usuarios', label: 'Usuarios', icon: <Users className="w-4 h-4" />, badge: kpis.totalUsers },
    { id: 'busquedas', label: 'Búsquedas', icon: <Search className="w-4 h-4" />, badge: kpis.totalSearches },
    {
      id: 'opiniones',
      label: 'Opiniones',
      icon: <MessageSquareQuote className="w-4 h-4" />,
      badge: kpis.pendingOpinions > 0 ? kpis.pendingOpinions : undefined,
    },
    { id: 'alertas', label: 'Alertas y avisos', icon: <Bell className="w-4 h-4" />, badge: kpis.activeAlertsCount },
    { id: 'autorizaciones', label: 'Autorizaciones', icon: <FolderOpen className="w-4 h-4" />, badge: authorizations.length },
    { id: 'privacidad', label: 'Privacidad ARCO', icon: <ShieldAlert className="w-4 h-4" /> },
  ];

  const getEventBadge = (eventType: ActivityEventType) => {
    switch (eventType) {
      case 'register':
        return { label: 'Registro', icon: <UserPlus className="w-3.5 h-3.5" />, cls: 'bg-[var(--azul-claro)] text-[var(--azul)] border-[var(--arena-borde)]' };
      case 'login':
        return { label: 'Acceso', icon: <LogIn className="w-3.5 h-3.5" />, cls: 'bg-[var(--arena-suave)] text-[var(--texto-principal)] border-[var(--arena-borde)]' };
      case 'property_view':
        return { label: 'Vista', icon: <Eye className="w-3.5 h-3.5" />, cls: 'bg-[var(--morado-suave)] text-[var(--morado)] border-[var(--morado)]/20' };
      case 'favorite_add':
        return { label: 'Corazón +', icon: <Heart className="w-3.5 h-3.5" />, cls: 'bg-[var(--terracota-suave)] text-[var(--terracota)] border-[var(--terracota)]/25' };
      case 'favorite_remove':
        return { label: 'Corazón -', icon: <Heart className="w-3.5 h-3.5" />, cls: 'bg-[var(--arena-suave)] text-[var(--texto-secundario)] border-[var(--arena-borde)]' };
      case 'price_alert_on':
      case 'price_alert_off':
        return { label: 'Alerta precio', icon: <Bell className="w-3.5 h-3.5 text-[var(--oro)]" />, cls: 'bg-[var(--oro-suave)] text-[var(--azul)] border-[var(--arena)]' };
      case 'property_search':
      case 'saved_search':
        return { label: 'Búsqueda', icon: <Search className="w-3.5 h-3.5" />, cls: 'bg-[var(--azul-claro)] text-[var(--azul)] border-[var(--arena-borde)]' };
      case 'whatsapp_click':
        return { label: 'WhatsApp', icon: <MessageCircle className="w-3.5 h-3.5" />, cls: 'bg-[var(--terracota-suave)] text-[var(--terracota)] border-[var(--terracota)]/25' };
      case 'opinion_submitted':
        return { label: 'Opinión', icon: <Star className="w-3.5 h-3.5 text-[var(--oro)] fill-[var(--oro)]" />, cls: 'bg-[var(--oro-suave)] text-[var(--azul)] border-[var(--arena)]' };
      case 'mortgage_calc':
        return { label: 'Calculadora', icon: <Calculator className="w-3.5 h-3.5" />, cls: 'bg-[var(--azul-claro)] text-[var(--azul)] border-[var(--arena-borde)]' };
      case 'article_read':
        return { label: 'Consejo leído', icon: <BookOpen className="w-3.5 h-3.5" />, cls: 'bg-[var(--arena-suave)] text-[var(--texto-principal)] border-[var(--arena-borde)]' };
      default:
        return { label: eventType, icon: <Clock className="w-3.5 h-3.5" />, cls: 'bg-[var(--arena-suave)] text-[var(--texto-principal)] border-[var(--arena-borde)]' };
    }
  };

  const selectedUser = selectedUserId ? usersMap.get(selectedUserId) || null : null;
  const selectedUserActivities = selectedUser ? activitiesByUser.get(selectedUser.uid) || [] : [];
  const selectedUserFavorites = selectedUser ? favoritesByUser.get(selectedUser.uid) || [] : [];
  const selectedUserSavedSearches = selectedUser
    ? allSavedSearches.filter((s) => s.userId === selectedUser.uid)
    : [];
  const selectedUserSubmittedSearches = selectedUser
    ? propertySearches.filter((s) => s.userId === selectedUser.uid)
    : [];
  const selectedUserOpinions = selectedUser
    ? opinions.filter((o) => o.userId === selectedUser.uid)
    : [];

  const filteredOpinions = opinions.filter((o) => {
    if (opinionStatusFilter !== 'all' && o.status !== opinionStatusFilter) return false;
    if (opinionSourceFilter !== 'all' && o.source !== opinionSourceFilter) return false;
    return true;
  });

  const maxChartCount = Math.max(1, ...registrationSeries.map((d) => d.count));

  const privacyTargetUser = privacyTargetUid ? usersMap.get(privacyTargetUid) : undefined;
  const privacyStats = useMemo(() => {
    if (!privacyTargetUid) return null;
    return {
      favorites: allFavorites.filter((f) => f.userId === privacyTargetUid).length,
      savedSearches: allSavedSearches.filter((s) => s.userId === privacyTargetUid).length,
      activities: activities.filter((a) => a.userId === privacyTargetUid).length,
      searches: propertySearches.filter((s) => s.userId === privacyTargetUid).length,
      opinions: opinions.filter((o) => o.userId === privacyTargetUid).length,
    };
  }, [privacyTargetUid, allFavorites, allSavedSearches, activities, propertySearches, opinions]);

  return (
    <div className="min-h-screen bg-[var(--arena-clara)] text-[var(--texto-oscuro)] flex flex-col lg:flex-row font-sans antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[var(--arena-borde)] z-30">
        <div className="px-5 py-4 border-b border-[var(--arena-borde)] flex items-center justify-between">
          <AgentBrandLogo agentName="Gonzalo Chocano" size="sm" />
        </div>

        <div className="px-4 py-3 border-b border-[var(--arena-borde)] bg-[var(--arena-clara)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--azul)]">
            Panel Privado Admin
          </div>
          <div className="text-xs text-[var(--texto-secundario)] truncate mt-0.5">{user?.email}</div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setSelectedUserId(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--azul)] text-white'
                    : 'text-[var(--texto-principal)] hover:bg-[var(--arena-clara)] hover:text-[var(--azul)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] tabular-nums font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.id === 'opiniones' && kpis.pendingOpinions > 0
                        ? 'bg-[var(--terracota-suave)] text-[var(--terracota)] border border-[var(--terracota)]/25'
                        : 'bg-[var(--arena-suave)] text-[var(--texto-principal)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--arena-borde)] space-y-1.5 bg-white">
          <div className="px-3 py-1.5 rounded-lg bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-[11px] text-[var(--texto-secundario)] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--azul)]" />
              <span>Cierre automático</span>
            </span>
            <strong className="tabular-nums text-[var(--texto-oscuro)]">{minutesRemaining} min</strong>
          </div>

          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--texto-principal)] hover:bg-[var(--arena-clara)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al sitio público</span>
          </button>

          <button
            type="button"
            onClick={() => void logout().finally(onExitAdmin)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[var(--terracota)] hover:bg-[var(--terracota-suave)] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-[var(--arena-borde)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="p-2 rounded-xl border border-[var(--arena-borde)] text-[var(--texto-principal)] hover:bg-[var(--arena-clara)]"
            aria-label="Abrir menú del panel"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-[var(--azul)] truncate">
              Panel Admin · Gonzalo Chocano
            </h1>
            <p className="text-[11px] text-[var(--texto-secundario)] truncate">
              Cierre por inactividad: {minutesRemaining} min
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExitAdmin}
          className="px-3 py-1.5 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-bold text-[var(--texto-principal)] hover:bg-[var(--arena-clara)] shrink-0"
        >
          Ver sitio
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[var(--azul)]/65 backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 bg-white h-full flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-4 border-b border-[var(--arena-borde)] flex items-center justify-between">
              <span className="text-sm font-extrabold text-[var(--azul)]">Menú Administrador</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg text-[var(--texto-secundario)] hover:bg-[var(--arena-clara)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setSelectedUserId(null);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold ${
                      active ? 'bg-[var(--azul)] text-white' : 'text-[var(--texto-principal)] hover:bg-[var(--arena-clara)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] tabular-nums ${
                          active ? 'bg-white/20 text-white' : 'bg-[var(--arena-suave)] text-[var(--texto-principal)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[var(--arena-borde)] space-y-2">
              <button
                type="button"
                onClick={onExitAdmin}
                className="w-full py-2 px-3 rounded-xl border border-[var(--arena-borde)] text-xs font-bold text-[var(--texto-principal)] flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al sitio público</span>
              </button>
              <button
                type="button"
                onClick={() => void logout().finally(onExitAdmin)}
                className="w-full py-2 px-3 rounded-xl bg-[var(--terracota-suave)] text-[var(--terracota)] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Top Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--azul)] tracking-tight">
                {selectedUser
                  ? `Detalle de usuario: ${selectedUser.displayName}`
                  : navItems.find((n) => n.id === activeSection)?.label || 'Panel'}
              </h2>
              <p className="text-xs text-[var(--texto-secundario)] mt-0.5">
                Acceso exclusivo verificado · Datos protegidos en servidor para gonzalochocano3243@gmail.com
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedUser && (
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[var(--arena-borde)] text-xs font-bold text-[var(--texto-principal)] hover:bg-[var(--arena-suave)] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver a usuarios</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void fetchAllAdminData()}
                disabled={isLoadingData}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-xs font-bold text-[var(--texto-principal)] hover:text-[var(--azul)] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          {toast && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3 ${
                toast.type === 'error'
                  ? 'bg-[var(--terracota-suave)] border-[var(--terracota)]/25 text-[var(--terracota)]'
                  : 'bg-[var(--verde-suave)] border-[var(--verde)]/25 text-[var(--verde)]'
              }`}
            >
              <span className="flex items-center gap-2">
                {toast.type === 'error' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                {toast.message}
              </span>
              <button type="button" onClick={() => setToast(null)} className="p-1">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loadError && (
            <div className="p-4 rounded-2xl bg-[var(--oro-suave)] border border-[var(--arena)] text-xs text-[var(--azul)] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[var(--oro)] shrink-0 mt-0.5" />
              <span>{loadError}</span>
            </div>
          )}

          {/* ==================== a) RESUMEN ==================== */}
          {activeSection === 'resumen' && !selectedUser && (
            <div className="space-y-6">
              {/* 8 KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[
                  { label: 'Total de usuarios', value: kpis.totalUsers, tone: 'text-[var(--azul)]', onClick: () => setActiveSection('usuarios') },
                  { label: 'Nuevos esta semana', value: kpis.newWeek, tone: 'text-[var(--texto-oscuro)]', onClick: () => setActiveSection('usuarios') },
                  { label: 'Nuevos este mes', value: kpis.newMonth, tone: 'text-[var(--texto-oscuro)]', onClick: () => setActiveSection('usuarios') },
                  { label: 'Usuarios activos (7d)', value: kpis.activeUsers7d, tone: 'text-[var(--azul)]', onClick: () => setActiveSection('usuarios') },
                  { label: 'Favoritos totales', value: kpis.totalFavorites, tone: 'text-[var(--terracota)]', onClick: () => setActiveSection('propiedades') },
                  { label: 'Búsquedas recibidas', value: kpis.totalSearches, tone: 'text-[var(--morado)]', onClick: () => setActiveSection('busquedas') },
                  { label: 'Clics a WhatsApp', value: kpis.whatsappClicks, tone: 'text-[var(--verde)]' },
                  {
                    label: 'Opiniones pendientes',
                    value: kpis.pendingOpinions,
                    tone: kpis.pendingOpinions > 0 ? 'text-[var(--terracota)]' : 'text-[var(--texto-oscuro)]',
                    onClick: () => {
                      setOpinionStatusFilter('pending');
                      setActiveSection('opiniones');
                    },
                  },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.onClick}
                    className={`text-left p-4 sm:p-5 rounded-2xl bg-white border border-[var(--arena-borde)] transition-colors ${
                      kpi.onClick ? 'hover:border-[var(--azul)] cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--texto-secundario)] block">
                      {kpi.label}
                    </span>
                    <span className={`text-2xl sm:text-3xl font-extrabold tabular-nums mt-1.5 block ${kpi.tone}`}>
                      {kpi.value}
                    </span>
                  </button>
                ))}
              </div>

              {/* Chart: Registros en el tiempo */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
                      Registros de cuentas en el tiempo
                    </h3>
                    <p className="text-xs text-[var(--texto-secundario)]">
                      Nuevas cuentas creadas por día en los últimos {chartDays} días
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs font-bold">
                    {([14, 30] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setChartDays(days)}
                        className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                          chartDays === days ? 'bg-white text-[var(--azul)] shadow-xs' : 'text-[var(--texto-secundario)]'
                        }`}
                      >
                        {days} días
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-end gap-1 sm:gap-1.5 h-44 border-b border-[var(--arena-borde)] pb-1">
                    {registrationSeries.map((day) => {
                      const heightPct = day.count > 0 ? Math.max(10, Math.round((day.count / maxChartCount) * 100)) : 4;
                      const isHovered = hoveredDayKey === day.key;
                      return (
                        <div
                          key={day.key}
                          onMouseEnter={() => setHoveredDayKey(day.key)}
                          onMouseLeave={() => setHoveredDayKey(null)}
                          className="flex-1 h-full flex flex-col justify-end items-center relative group cursor-pointer"
                        >
                          {isHovered && (
                            <div className="absolute -top-9 z-10 px-2 py-1 rounded-lg bg-[var(--azul)] text-white text-[10px] font-bold whitespace-nowrap pointer-events-none">
                              {day.fullDate}: {day.count}
                            </div>
                          )}
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full rounded-t-md transition-all ${
                              day.count > 0
                                ? isHovered
                                  ? 'bg-[var(--terracota)]'
                                  : 'bg-[var(--azul)]'
                                : 'bg-[var(--arena-suave)]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[10px] font-semibold text-[var(--texto-secundario)] mt-1.5">
                    <span>{registrationSeries[0]?.label}</span>
                    <span>{registrationSeries[Math.floor(registrationSeries.length / 2)]?.label}</span>
                    <span>{registrationSeries[registrationSeries.length - 1]?.label}</span>
                  </div>
                </div>
              </div>

              {/* Activity Highlights & Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">
                    Distribución de interacciones registradas
                  </h3>
                  <div className="space-y-2.5">
                    {eventBreakdown.map((item) => {
                      const maxEv = Math.max(1, eventBreakdown[0]?.count || 1);
                      const pct = Math.round((item.count / maxEv) * 100);
                      return (
                        <div key={item.key} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-[var(--texto-principal)]">{item.label}</span>
                            <span className="font-extrabold tabular-nums text-[var(--azul)]">{item.count}</span>
                          </div>
                          <div className="h-2 rounded-full bg-[var(--arena-suave)] overflow-hidden">
                            <div
                              style={{ width: `${item.count > 0 ? Math.max(4, pct) : 0}%` }}
                              className="h-full bg-[var(--azul)] rounded-full"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">
                    Últimos eventos de usuarios con sesión iniciada
                  </h3>
                  {activities.length === 0 ? (
                    <p className="text-xs text-[var(--texto-secundario)] py-8 text-center">
                      Aún no se han registrado interacciones de usuarios autenticados.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--arena-suave)]">
                      {activities.slice(0, 10).map((act) => {
                        const badge = getEventBadge(act.eventType);
                        return (
                          <div
                            key={act.id}
                            className="py-2.5 flex items-start justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${badge.cls}`}>
                                  {badge.icon}
                                  {badge.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (usersMap.has(act.userId)) {
                                      setActiveSection('usuarios');
                                      setSelectedUserId(act.userId);
                                    }
                                  }}
                                  className="font-bold text-[var(--texto-oscuro)] hover:text-[var(--terracota)] cursor-pointer"
                                >
                                  {act.userName}
                                </button>
                              </div>
                              <p className="text-[var(--texto-secundario)] break-words">{act.summary}</p>
                            </div>
                            <span className="text-[11px] text-[var(--texto-secundario)] shrink-0 tabular-nums">
                              {formatDateTimePe(act.createdAt)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== c) DETALLE DE USUARIO ==================== */}
          {selectedUser && (
            <div className="space-y-6">
              {/* Profile Summary Header */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="w-11 h-11 rounded-full bg-[var(--azul)] text-white font-extrabold flex items-center justify-center text-base">
                      {selectedUser.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-[var(--azul)] leading-tight">
                        {selectedUser.displayName}
                      </h3>
                      <p className="text-xs text-[var(--texto-secundario)]">
                        {selectedUser.email} {selectedUser.phone ? `· ${selectedUser.phone}` : '· Sin teléfono'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-[var(--texto-secundario)] pt-2">
                    <span>
                      <strong>Registrado:</strong> {formatDateTimePe(selectedUser.createdAt)}
                    </span>
                    <span>
                      <strong>Último acceso:</strong>{' '}
                      {formatDateTimePe(selectedUser.lastLoginAt || selectedUser.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {buildWhatsAppHref(selectedUser.phone, selectedUser.displayName) ? (
                    <a
                      href={buildWhatsAppHref(selectedUser.phone, selectedUser.displayName)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs font-bold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Escribir por WhatsApp</span>
                    </a>
                  ) : (
                    <span className="px-3 py-2 rounded-xl bg-[var(--arena-suave)] text-[var(--texto-secundario)] text-xs font-semibold">
                      Sin teléfono registrado
                    </span>
                  )}
                </div>
              </div>

              {/* Detail Sub-metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)]">
                  <span className="text-[11px] font-bold text-[var(--texto-secundario)] uppercase">Favoritos</span>
                  <div className="text-2xl font-extrabold tabular-nums text-[var(--terracota)] mt-1">
                    {selectedUserFavorites.length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)]">
                  <span className="text-[11px] font-bold text-[var(--texto-secundario)] uppercase">Alertas activas</span>
                  <div className="text-2xl font-extrabold tabular-nums text-[var(--morado)] mt-1">
                    {selectedUserFavorites.filter((f) => f.priceAlert).length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)]">
                  <span className="text-[11px] font-bold text-[var(--texto-secundario)] uppercase">Búsquedas</span>
                  <div className="text-2xl font-extrabold tabular-nums text-[var(--azul)] mt-1">
                    {selectedUserSavedSearches.length + selectedUserSubmittedSearches.length}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)]">
                  <span className="text-[11px] font-bold text-[var(--texto-secundario)] uppercase">Interacciones</span>
                  <div className="text-2xl font-extrabold tabular-nums text-[var(--texto-oscuro)] mt-1">
                    {selectedUserActivities.length}
                  </div>
                </div>
              </div>

              {/* Detail Sub-tabs */}
              <div className="bg-white rounded-2xl border border-[var(--arena-borde)] overflow-hidden">
                <div className="px-4 py-3 bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] flex flex-wrap gap-2">
                  {[
                    { id: 'timeline' as const, label: `Línea de tiempo (${selectedUserActivities.length})` },
                    { id: 'favorites' as const, label: `Favoritos y alertas (${selectedUserFavorites.length})` },
                    {
                      id: 'searches' as const,
                      label: `Búsquedas (${selectedUserSavedSearches.length + selectedUserSubmittedSearches.length})`,
                    },
                    { id: 'opinions' as const, label: `Opiniones (${selectedUserOpinions.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setUserDetailTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        userDetailTab === tab.id
                          ? 'bg-[var(--azul)] text-white'
                          : 'bg-white border border-[var(--arena-borde)] text-[var(--texto-principal)] hover:bg-[var(--arena-suave)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-5">
                  {userDetailTab === 'timeline' && (
                    selectedUserActivities.length === 0 ? (
                      <p className="text-xs text-[var(--texto-secundario)] text-center py-6">
                        Sin eventos registrados todavía para este usuario.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedUserActivities.map((act) => {
                          const badge = getEventBadge(act.eventType);
                          return (
                            <div
                              key={act.id}
                              className="p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${badge.cls}`}>
                                    {badge.icon}
                                    {badge.label}
                                  </span>
                                  {act.section && (
                                    <span className="text-[11px] font-semibold text-[var(--texto-secundario)]">
                                      {act.section}
                                    </span>
                                  )}
                                  {typeof act.durationSeconds === 'number' && (
                                    <span className="text-[11px] font-bold text-[var(--azul)]">
                                      · Tiempo: {formatDuration(act.durationSeconds)}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-medium text-[var(--texto-oscuro)]">{act.summary}</p>
                              </div>
                              <span className="text-[11px] text-[var(--texto-secundario)] tabular-nums shrink-0">
                                {formatDateTimePe(act.createdAt)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}

                  {userDetailTab === 'favorites' && (
                    selectedUserFavorites.length === 0 ? (
                      <p className="text-xs text-[var(--texto-secundario)] text-center py-6">
                        Este usuario no tiene propiedades guardadas con corazón.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedUserFavorites.map((fav) => {
                          const prop = propertiesMap.get(fav.propertyId);
                          return (
                            <div
                              key={fav.propertyId}
                              className="p-3.5 rounded-xl border border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-xs font-bold text-[var(--texto-oscuro)]">
                                  {prop?.title || fav.propertyId}
                                </div>
                                <div className="text-[11px] text-[var(--texto-secundario)]">
                                  {prop ? `${prop.district} · ${prop.price}` : ''} · Guardado el{' '}
                                  {formatDatePe(fav.addedAt)}
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  fav.priceAlert
                                    ? 'bg-[var(--oro-suave)] border-[var(--arena)] text-[var(--azul)]'
                                    : 'bg-[var(--arena-suave)] border-[var(--arena-borde)] text-[var(--texto-secundario)]'
                                }`}
                              >
                                {fav.priceAlert ? 'Alerta de precio ACTIVA' : 'Alerta desactivada'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}

                  {userDetailTab === 'searches' && (
                    selectedUserSavedSearches.length === 0 && selectedUserSubmittedSearches.length === 0 ? (
                      <p className="text-xs text-[var(--texto-secundario)] text-center py-6">
                        Este usuario no tiene búsquedas enviadas ni guardadas.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedUserSubmittedSearches.map((s) => (
                          <div
                            key={s.id}
                            className="p-3.5 rounded-xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-0.5 text-xs">
                              <div className="font-bold text-[var(--azul)]">
                                Solicitud: {s.propertyType} ({s.operation}) en {s.zone}
                              </div>
                              <div className="text-[var(--texto-secundario)]">
                                Presupuesto: <strong>{s.budgetRange}</strong> · Dorms: {s.bedrooms} ·{' '}
                                {formatDateTimePe(s.createdAt)}
                              </div>
                            </div>
                            {s.mapsUrl && s.mapsUrl.startsWith('http') && (
                              <a
                                href={s.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[var(--arena-borde)] text-xs font-bold text-[var(--azul)] hover:text-[var(--terracota)]"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                                <span>Google Maps</span>
                              </a>
                            )}
                          </div>
                        ))}
                        {selectedUserSavedSearches.map((s) => (
                          <div
                            key={s.id}
                            className="p-3.5 rounded-xl border border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-bold text-[var(--texto-oscuro)]">Guardada: {s.title}</div>
                              <div className="text-[var(--texto-secundario)]">
                                Distrito: {s.district} · Operación: {s.operation} · {formatDatePe(s.createdAt)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  )}

                  {userDetailTab === 'opinions' && (
                    selectedUserOpinions.length === 0 ? (
                      <p className="text-xs text-[var(--texto-secundario)] text-center py-6">
                        Este usuario no ha dejado opiniones.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedUserOpinions.map((op) => (
                          <div
                            key={`${op.source}-${op.id}`}
                            className="p-3.5 rounded-xl border border-[var(--arena-borde)] space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[var(--texto-oscuro)]">
                                {op.source === 'property'
                                  ? `Propiedad: ${op.propertyTitle || op.propertyId}`
                                  : `Atención · ${op.operation}`}
                              </span>
                              <span className="inline-flex items-center gap-1 font-bold text-[var(--azul)]">
                                <Star className="w-3.5 h-3.5 text-[var(--oro)] fill-[var(--oro)]" />
                                {op.rating} · {op.status}
                              </span>
                            </div>
                            <p className="text-[var(--texto-secundario)]">"{op.text}"</p>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== b) USUARIOS ==================== */}
          {activeSection === 'usuarios' && !selectedUser && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="flex flex-1 flex-wrap gap-2.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-[var(--texto-secundario)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Buscar por nombre, correo o teléfono..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--arena-borde)] text-xs focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
                    />
                  </div>

                  <select
                    value={userDateFilter}
                    onChange={(e) => setUserDateFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold text-[var(--texto-principal)]"
                  >
                    <option value="all">Todas las fechas</option>
                    <option value="today">Registrados hoy</option>
                    <option value="7d">Últimos 7 días</option>
                    <option value="30d">Últimos 30 días</option>
                  </select>

                  <select
                    value={userActivityFilter}
                    onChange={(e) => setUserActivityFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold text-[var(--texto-principal)]"
                  >
                    <option value="all">Toda actividad</option>
                    <option value="active">Con interacciones</option>
                    <option value="inactive">Sin interacciones</option>
                  </select>

                  <select
                    value={userAlertFilter}
                    onChange={(e) => setUserAlertFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold text-[var(--texto-principal)]"
                  >
                    <option value="all">Alertas: Todas</option>
                    <option value="with_alerts">Con alertas activas</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleExportUsersCsv}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar CSV ({filteredUsers.length})</span>
                </button>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block bg-white rounded-2xl border border-[var(--arena-borde)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] text-[var(--texto-secundario)] uppercase text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Usuario</th>
                        <th className="py-3 px-3">Teléfono</th>
                        <th className="py-3 px-3">Registro</th>
                        <th className="py-3 px-3">Último acceso</th>
                        <th className="py-3 px-3 text-center">Favoritos</th>
                        <th className="py-3 px-3 text-center">Interacciones</th>
                        <th className="py-3 px-4 text-right">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--arena-suave)]">
                      {filteredUsers.map((u) => {
                        const uFavs = favoritesByUser.get(u.uid) || [];
                        const uActs = activitiesByUser.get(u.uid) || [];
                        return (
                          <tr
                            key={u.uid}
                            onClick={() => setSelectedUserId(u.uid)}
                            className="hover:bg-[var(--arena-clara)] cursor-pointer transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div className="font-bold text-[var(--texto-oscuro)]">{u.displayName}</div>
                              <div className="text-[11px] text-[var(--texto-secundario)]">{u.email}</div>
                            </td>
                            <td className="py-3 px-3 text-[var(--texto-principal)]">{u.phone || '—'}</td>
                            <td className="py-3 px-3 text-[var(--texto-secundario)] tabular-nums">
                              {formatDatePe(u.createdAt)}
                            </td>
                            <td className="py-3 px-3 text-[var(--texto-secundario)] tabular-nums">
                              {formatDateTimePe(u.lastLoginAt || u.createdAt)}
                            </td>
                            <td className="py-3 px-3 text-center font-bold tabular-nums text-[var(--terracota)]">
                              {uFavs.length}
                            </td>
                            <td className="py-3 px-3 text-center font-bold tabular-nums text-[var(--azul)]">
                              {uActs.length}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className="inline-flex items-center gap-1 text-[var(--azul)] font-bold">
                                Ver
                                <ChevronRight className="w-3.5 h-3.5" />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-[var(--texto-secundario)]">
                            No se encontraron usuarios con esos filtros.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile User Cards */}
              <div className="md:hidden space-y-2.5">
                {filteredUsers.map((u) => {
                  const uFavs = favoritesByUser.get(u.uid) || [];
                  const uActs = activitiesByUser.get(u.uid) || [];
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => setSelectedUserId(u.uid)}
                      className="w-full text-left p-4 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[var(--texto-oscuro)]">{u.displayName}</div>
                          <div className="text-xs text-[var(--texto-secundario)]">{u.email}</div>
                          <div className="text-xs text-[var(--texto-principal)] mt-0.5">{u.phone || 'Sin teléfono'}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--texto-secundario)] shrink-0 mt-1" />
                      </div>
                      <div className="flex items-center gap-4 pt-2 border-t border-[var(--arena-suave)] text-[11px] font-semibold">
                        <span className="text-[var(--terracota)]">{uFavs.length} favoritos</span>
                        <span className="text-[var(--azul)]">{uActs.length} interacciones</span>
                        <span className="text-[var(--texto-secundario)] ml-auto">{formatDatePe(u.createdAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== d) PROPIEDADES ==================== */}
          {activeSection === 'propiedades' && !selectedUser && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-white border border-[var(--arena-borde)] rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPropSubView('rankings')}
                    className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                      propSubView === 'rankings' ? 'bg-[var(--azul)] text-white' : 'text-[var(--texto-secundario)]'
                    }`}
                  >
                    Rankings y Precio Rápido
                  </button>
                  <button
                    type="button"
                    onClick={() => setPropSubView('catalog')}
                    className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                      propSubView === 'catalog' ? 'bg-[var(--azul)] text-white' : 'text-[var(--texto-secundario)]'
                    }`}
                  >
                    Catálogo Completo ({properties.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartCreateProp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Publicar propiedad</span>
                </button>
              </div>

              {propSubView === 'rankings' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Top Most Viewed */}
                  <div className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                    <h3 className="text-sm font-extrabold text-[var(--azul)] flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[var(--azul)]" />
                      <span>Propiedades más vistas</span>
                    </h3>
                    <div className="space-y-3">
                      {propertyAnalytics.topViewed.map((row, idx) => (
                        <div
                          key={row.property.id}
                          className="p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-[11px] font-extrabold text-[var(--azul)]">
                                #{idx + 1} · {row.property.district}
                              </span>
                              <h4 className="text-xs sm:text-sm font-bold text-[var(--texto-oscuro)] truncate">
                                {row.property.title}
                              </h4>
                              <p className="text-xs font-extrabold text-[var(--azul)] mt-0.5">
                                {row.property.price}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-base font-extrabold tabular-nums text-[var(--texto-oscuro)]">
                                {row.views} vistas
                              </div>
                              <div className="text-[11px] text-[var(--texto-secundario)]">
                                Promedio {formatDuration(row.avgSeconds)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Top Most Favorited + Who saved them + Quick Price Edit */}
                  <div className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                    <h3 className="text-sm font-extrabold text-[var(--azul)] flex items-center gap-2">
                      <Heart className="w-4 h-4 text-[var(--terracota)]" />
                      <span>Más guardadas en favoritos y edición de precio</span>
                    </h3>
                    <div className="space-y-3">
                      {propertyAnalytics.topFavorited.map((row, idx) => {
                        const isExpanded = expandedFavPropId === row.property.id;
                        const isEditingPrice = inlinePricePropId === row.property.id;
                        return (
                          <div
                            key={row.property.id}
                            className="p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <span className="text-[11px] font-extrabold text-[var(--terracota)]">
                                  #{idx + 1} · {row.property.operation}
                                </span>
                                <h4 className="text-xs sm:text-sm font-bold text-[var(--texto-oscuro)] truncate">
                                  {row.property.title}
                                </h4>
                                <p className="text-xs font-extrabold text-[var(--azul)] mt-0.5">
                                  {row.property.price}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-base font-extrabold tabular-nums text-[var(--terracota)]">
                                  {row.favCount} ♥
                                </div>
                                <div className="text-[11px] text-[var(--morado)] font-semibold">
                                  {row.alertsCount} alerta(s)
                                </div>
                              </div>
                            </div>

                            {/* Quick price edit or show users */}
                            {isEditingPrice ? (
                              <div className="flex items-center gap-2 pt-1">
                                <input
                                  type="text"
                                  value={inlinePriceValue}
                                  onChange={(e) => setInlinePriceValue(e.target.value)}
                                  className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--azul)] bg-white text-xs font-bold text-[var(--azul)]"
                                  placeholder="Ej. US$ 260,000"
                                />
                                <button
                                  type="button"
                                  onClick={() => void handleSaveInlinePrice(row.property)}
                                  className="px-3 py-1.5 rounded-lg bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold cursor-pointer"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInlinePricePropId(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[var(--arena-suave)] text-[var(--texto-principal)] text-xs font-bold cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInlinePricePropId(row.property.id);
                                    setInlinePriceValue(row.property.price);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-[11px] font-bold text-[var(--azul)] cursor-pointer"
                                >
                                  <Edit2 className="w-3 h-3" />
                                  <span>Editar precio (dispara alertas)</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedFavPropId(isExpanded ? null : row.property.id)
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[var(--arena-borde)] text-[11px] font-bold text-[var(--texto-principal)] cursor-pointer"
                                >
                                  <Users className="w-3 h-3" />
                                  <span>{isExpanded ? 'Ocultar usuarios' : `Ver quiénes (${row.favCount})`}</span>
                                </button>
                              </div>
                            )}

                            {isExpanded && (
                              <div className="pt-2 border-t border-[var(--arena-borde)] space-y-1.5">
                                {row.favRecords.length === 0 ? (
                                  <p className="text-[11px] text-[var(--texto-secundario)]">
                                    Ningún usuario la tiene en favoritos actualmente.
                                  </p>
                                ) : (
                                  row.favRecords.map((f) => {
                                    const u = usersMap.get(f.userId);
                                    return (
                                      <div
                                        key={f.userId}
                                        className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-lg border border-[var(--arena-borde)]"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (u) {
                                              setActiveSection('usuarios');
                                              setSelectedUserId(u.uid);
                                            }
                                          }}
                                          className="font-bold text-[var(--texto-oscuro)] hover:text-[var(--terracota)] text-left cursor-pointer"
                                        >
                                          {u ? `${u.displayName} (${u.email})` : f.userId}
                                        </button>
                                        <span className="text-[10px] font-bold text-[var(--morado)]">
                                          {f.priceAlert ? 'Alerta ON' : 'Sin alerta'}
                                        </span>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {propSubView === 'catalog' && (
                <div className="bg-white rounded-2xl border border-[var(--arena-borde)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[var(--arena-clara)] border-b border-[var(--arena-borde)] text-[var(--texto-secundario)] uppercase text-[11px]">
                        <tr>
                          <th className="py-3 px-4">Propiedad</th>
                          <th className="py-3 px-3">Distrito</th>
                          <th className="py-3 px-3">Operación</th>
                          <th className="py-3 px-3">Estado</th>
                          <th className="py-3 px-3">Precio</th>
                          <th className="py-3 px-3 text-center">Vistas</th>
                          <th className="py-3 px-3 text-center">Favoritos</th>
                          <th className="py-3 px-4 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--arena-suave)]">
                        {propertyAnalytics.rows.map((row) => (
                          <tr key={row.property.id} className="hover:bg-[var(--arena-clara)]">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={row.property.image}
                                  alt={row.property.title}
                                  className="w-12 h-9 rounded-lg object-cover shrink-0"
                                />
                                <div>
                                  <div className="font-bold text-[var(--texto-oscuro)] line-clamp-1">
                                    {row.property.title}
                                  </div>
                                  <div className="text-[11px] text-[var(--texto-secundario)]">
                                    {row.property.propertyType}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-[var(--texto-principal)]">{row.property.district}</td>
                            <td className="py-3 px-3 font-semibold">{row.property.operation}</td>
                            <td className="py-3 px-3">
                              <select
                                value={row.property.status || 'disponible'}
                                onChange={(e) =>
                                  void handleUpdatePropertyStatus(
                                    row.property,
                                    e.target.value as 'disponible' | 'reservada' | 'vendida'
                                  )
                                }
                                aria-label={`Estado de ${row.property.title}`}
                                className="px-2.5 py-1 rounded-lg border border-[var(--arena-borde)] bg-white text-[11px] font-bold text-[var(--texto-oscuro)] cursor-pointer"
                              >
                                <option value="disponible">Disponible</option>
                                <option value="reservada">Reservada</option>
                                <option value="vendida">Vendida</option>
                              </select>
                            </td>
                            <td className="py-3 px-3 font-extrabold text-[var(--azul)] whitespace-nowrap">
                              {row.property.price}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums font-bold">
                              {row.views}
                            </td>
                            <td className="py-3 px-3 text-center tabular-nums font-bold text-[var(--terracota)]">
                              {row.favCount}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditProp(row.property)}
                                  className="p-1.5 rounded-lg bg-[var(--arena-suave)] hover:bg-[var(--azul)] hover:text-white text-[var(--texto-principal)] cursor-pointer"
                                  title="Editar propiedad y precio"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`¿Eliminar "${row.property.title}" del catálogo?`)) {
                                      void deleteProperty(row.property.id);
                                      showToast('Propiedad eliminada del catálogo.');
                                    }
                                  }}
                                  className="p-1.5 rounded-lg bg-[var(--arena-suave)] hover:bg-[var(--terracota)] hover:text-white text-[var(--texto-secundario)] cursor-pointer"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {propSubView === 'form' && editingProp && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)] flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
                        Editar propiedad: {editingProp.title}
                      </h3>
                      <p className="text-xs text-[var(--texto-secundario)]">
                        Si modificas el precio se enviarán alertas automáticas a usuarios interesados.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProp(null);
                        setPropSubView('catalog');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[var(--arena-suave)] hover:bg-[var(--arena-borde)] text-xs font-bold text-[var(--texto-principal)] cursor-pointer"
                    >
                      Volver al catálogo
                    </button>
                  </div>

                  <PropertyPublisherForm
                    key={`edit-${editingProp.id}-${publishFormKey}`}
                    initialProperty={editingProp}
                    onSuccess={(_, message) => {
                      showToast(message);
                      setEditingProp(null);
                      setPropSubView('catalog');
                    }}
                    onCancel={() => {
                      setEditingProp(null);
                      setPropSubView('catalog');
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* ==================== PUBLICAR PROPIEDAD (EXCLUSIVO ADMIN) ==================== */}
          {activeSection === 'publicar' && !selectedUser && (
            <div className="space-y-4 max-w-4xl">
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[var(--azul)] to-[var(--morado)] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--arena)]">
                    Apartado exclusivo del administrador
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold">
                    Publicar cualquier tipo de propiedad (Venta o Alquiler)
                  </h3>
                  <p className="text-xs text-[var(--arena-clara)] mt-0.5">
                    Completa las especificaciones técnicas, legales, condiciones de venta o alquiler, fotos optimizadas y ubicación en mapa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSection('propiedades');
                    setPropSubView('catalog');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Ver catálogo ({properties.length})
                </button>
              </div>

              <PropertyPublisherForm
                key={`new-${publishFormKey}`}
                onSuccess={(_, message) => {
                  showToast(message);
                  setPublishFormKey((k) => k + 1);
                  setActiveSection('propiedades');
                  setPropSubView('catalog');
                }}
              />
            </div>
          )}

          {/* ==================== e) BÚSQUEDAS ==================== */}
          {activeSection === 'busquedas' && !selectedUser && (
            <div className="space-y-6">
              {/* Demand Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-3">
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">Zonas más buscadas (Demanda)</h3>
                  {searchAnalytics.topZones.length === 0 ? (
                    <p className="text-xs text-[var(--texto-secundario)]">Sin datos de zonas aún.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {searchAnalytics.topZones.map((z) => {
                        const maxZ = searchAnalytics.topZones[0]?.count || 1;
                        return (
                          <div key={z.zone} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-bold text-[var(--texto-oscuro)]">{z.zone}</span>
                              <span className="tabular-nums font-extrabold text-[var(--azul)]">{z.count}</span>
                            </div>
                            <div className="h-2 bg-[var(--arena-suave)] rounded-full overflow-hidden">
                              <div
                                style={{ width: `${Math.round((z.count / maxZ) * 100)}%` }}
                                className="h-full bg-[var(--azul)] rounded-full"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">Operación y tipos de inmueble solicitados</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[var(--azul-claro)] border border-[var(--arena-borde)]">
                      <span className="text-[11px] font-bold text-[var(--azul)] uppercase">Compra</span>
                      <div className="text-2xl font-extrabold tabular-nums text-[var(--texto-oscuro)] mt-0.5">
                        {searchAnalytics.opCounts.Comprar}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[var(--verde-suave)] border border-[var(--verde)]/25">
                      <span className="text-[11px] font-bold text-[var(--verde)] uppercase">Alquiler</span>
                      <div className="text-2xl font-extrabold tabular-nums text-[var(--texto-oscuro)] mt-0.5">
                        {searchAnalytics.opCounts.Alquilar}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {searchAnalytics.topTypes.map((t) => (
                      <span
                        key={t.type}
                        className="px-3 py-1 rounded-xl bg-[var(--arena-suave)] text-xs font-bold text-[var(--texto-principal)]"
                      >
                        {t.type}: {t.count}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Filter & List of Searches with Google Maps link */}
              <div className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">
                    Búsquedas enviadas ({searchAnalytics.filtered.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={searchDemandQuery}
                      onChange={(e) => setSearchDemandQuery(e.target.value)}
                      placeholder="Filtrar por zona, tipo o presupuesto..."
                      className="px-3 py-1.5 rounded-xl border border-[var(--arena-borde)] text-xs"
                    />
                    <select
                      value={searchDemandOp}
                      onChange={(e) => setSearchDemandOp(e.target.value as any)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold"
                    >
                      <option value="all">Todas las operaciones</option>
                      <option value="Comprar">Comprar</option>
                      <option value="Alquilar">Alquilar</option>
                    </select>
                  </div>
                </div>

                {searchAnalytics.filtered.length === 0 ? (
                  <p className="text-xs text-[var(--texto-secundario)] text-center py-8">
                    Aún no hay búsquedas registradas de usuarios con sesión iniciada.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {searchAnalytics.filtered.map((s) => {
                      const resolvedMapsUrl =
                        s.mapsUrl && s.mapsUrl.startsWith('http')
                          ? s.mapsUrl
                          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${s.zone || 'Lima'}, Perú`
                            )}`;
                      return (
                        <div
                          key={s.id}
                          className="p-4 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 text-xs">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md bg-[var(--azul)] text-white font-bold text-[10px]">
                                {s.operation}
                              </span>
                              <span className="font-extrabold text-[var(--texto-oscuro)]">
                                {s.propertyType} en {s.zone}
                              </span>
                              <span className="font-bold text-[var(--azul)]">{s.budgetRange}</span>
                            </div>
                            <div className="text-[var(--texto-secundario)]">
                              Cliente: <strong>{s.userName}</strong> ({s.userEmail}
                              {s.phone ? ` · ${s.phone}` : ''}) · Dorms: {s.bedrooms} ·{' '}
                              {formatDateTimePe(s.createdAt)}
                            </div>
                            {s.comments && <p className="text-[var(--texto-secundario)] italic">"{s.comments}"</p>}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={resolvedMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-xs font-bold text-[var(--azul)]"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              <span>Ver en Google Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== f) OPINIONES ==================== */}
          {activeSection === 'opiniones' && !selectedUser && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white border border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'pending', label: `Pendientes (${opinions.filter((o) => o.status === 'pending').length})` },
                      { id: 'approved', label: `Aprobadas (${opinions.filter((o) => o.status === 'approved').length})` },
                      { id: 'hidden', label: `Ocultas (${opinions.filter((o) => o.status === 'hidden').length})` },
                      { id: 'all', label: `Todas (${opinions.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOpinionStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        opinionStatusFilter === f.id
                          ? 'bg-[var(--azul)] text-white'
                          : 'bg-[var(--arena-suave)] text-[var(--texto-principal)] hover:bg-[var(--arena-borde)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <select
                  value={opinionSourceFilter}
                  onChange={(e) => setOpinionSourceFilter(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold"
                >
                  <option value="all">Todas (Propiedades + Atención)</option>
                  <option value="property">Solo propiedades</option>
                  <option value="agent">Solo sobre mi atención</option>
                </select>
              </div>

              {filteredOpinions.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white border border-[var(--arena-borde)] text-center text-xs text-[var(--texto-secundario)]">
                  No hay opiniones en esta categoría.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOpinions.map((op) => (
                    <div
                      key={`${op.source}-${op.id}`}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-[var(--arena-borde)] flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[var(--texto-oscuro)]">{op.authorName}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--oro-suave)] border border-[var(--arena)] text-[var(--azul)] text-xs font-extrabold">
                            <Star className="w-3 h-3 text-[var(--oro)] fill-[var(--oro)]" />
                            {op.rating}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[var(--arena-suave)] text-[var(--texto-principal)] text-[10px] font-bold">
                            {op.source === 'property'
                              ? `Propiedad: ${
                                  op.propertyTitle ||
                                  propertiesMap.get(op.propertyId || '')?.title ||
                                  op.propertyId
                                }`
                              : `Sobre mi atención (${op.operation || 'Asesoría'})`}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              op.status === 'approved'
                                ? 'bg-[var(--verde-suave)] text-[var(--verde)] border border-[var(--verde)]/25'
                                : op.status === 'hidden'
                                ? 'bg-[var(--arena-suave)] text-[var(--texto-secundario)] border border-[var(--arena-borde)]'
                                : 'bg-[var(--oro-suave)] text-[var(--azul)] border border-[var(--arena)]'
                            }`}
                          >
                            {op.status === 'approved'
                              ? 'Aprobada'
                              : op.status === 'hidden'
                              ? 'Oculta'
                              : 'Pendiente'}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--texto-principal)] leading-relaxed">"{op.text}"</p>
                        <div className="text-[11px] text-[var(--texto-secundario)]">{formatDateTimePe(op.createdAt)}</div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {op.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => void handleSetOpinionStatus(op, 'approved')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--verde)] hover:bg-[var(--verde-hover)] text-white text-xs font-bold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Aprobar</span>
                          </button>
                        )}
                        {op.status !== 'hidden' && (
                          <button
                            type="button"
                            onClick={() => void handleSetOpinionStatus(op, 'hidden')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--arena-suave)] hover:bg-[var(--arena-borde)] text-[var(--texto-principal)] text-xs font-bold cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>Ocultar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm('¿Eliminar permanentemente esta opinión?')) {
                              void handleDeleteOpinion(op);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--terracota-suave)] hover:bg-[var(--terracota)] text-[var(--terracota)] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== g) ALERTAS Y NOTIFICACIONES ==================== */}
          {activeSection === 'alertas' && !selectedUser && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Composer */}
              <form
                onSubmit={handleSendManualNotification}
                className="lg:col-span-5 p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4 h-fit"
              >
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--azul)]">
                    Enviar aviso manual dentro del sitio
                  </h3>
                  <p className="text-xs text-[var(--texto-secundario)] mt-0.5">
                    Llega de inmediato a la campanita de notificaciones del usuario seleccionado o de todos.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--texto-principal)] mb-1">Destinatario</label>
                  <select
                    value={notifTargetUid}
                    onChange={(e) => setNotifTargetUid(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-semibold"
                  >
                    <option value="ALL">Todos los usuarios registrados ({usersList.length})</option>
                    {usersList.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {u.displayName} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--texto-principal)] mb-1">Título del aviso</label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Ej. Nueva oportunidad exclusiva en Miraflores"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--texto-principal)] mb-1">Mensaje</label>
                  <textarea
                    rows={4}
                    required
                    maxLength={500}
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    placeholder="Escribe el aviso que verán dentro de su cuenta..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-xs resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingNotif}
                  className="w-full py-2.5 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sendingNotif ? 'Enviando...' : 'Enviar aviso en el sitio'}</span>
                </button>
              </form>

              {/* Active Price Alerts Table */}
              <div className="lg:col-span-7 p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                <h3 className="text-sm font-extrabold text-[var(--azul)]">
                  Alertas de precio activas ({allFavorites.filter((f) => f.priceAlert).length})
                </h3>
                {allFavorites.filter((f) => f.priceAlert).length === 0 ? (
                  <p className="text-xs text-[var(--texto-secundario)] text-center py-8">
                    No hay alertas de precio activadas en este momento.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {allFavorites
                      .filter((f) => f.priceAlert)
                      .map((f, idx) => {
                        const u = usersMap.get(f.userId);
                        const prop = propertiesMap.get(f.propertyId);
                        return (
                          <div
                            key={`${f.userId}-${f.propertyId}-${idx}`}
                            className="p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-bold text-[var(--texto-oscuro)]">
                                {u ? `${u.displayName} (${u.email})` : f.userId}
                              </div>
                              <div className="text-[var(--texto-secundario)] mt-0.5">
                                Propiedad: <strong>{prop?.title || f.propertyId}</strong>{' '}
                                {prop ? `· ${prop.price}` : ''}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSection('propiedades');
                                setPropSubView('rankings');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-white border border-[var(--arena-borde)] text-[var(--azul)] font-bold hover:border-[var(--azul)] cursor-pointer"
                            >
                              Ir a precio
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== AUTORIZACIONES (PRESERVED) ==================== */}
          {activeSection === 'autorizaciones' && !selectedUser && (
            <div className="space-y-4">
              {authorizations.length === 0 ? (
                <div className="p-10 rounded-2xl bg-white border border-[var(--arena-borde)] text-center text-xs text-[var(--texto-secundario)]">
                  Aún no hay solicitudes de autorización registradas.
                </div>
              ) : (
                authorizations.map((item) => {
                  const loadedFiles = authFilesMap[item.id];
                  const categoryLabel: Record<string, string> = {
                    hr_pu: 'HR / PU',
                    copia_literal: 'Copia Literal',
                    dni_ce: 'DNI / C.E.',
                    fotos: 'Foto de propiedad',
                    autorizacion: 'Autorización firmada',
                  };
                  return (
                    <div
                      key={item.id}
                      className="p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                item.kind === 'rental'
                                  ? 'bg-[var(--verde-suave)] text-[var(--verde)] border border-[var(--verde)]/25'
                                  : 'bg-[var(--azul-claro)] text-[var(--azul)] border border-[var(--arena-borde)]'
                              }`}
                            >
                              {item.kind === 'rental' ? 'Alquiler Depto' : 'Venta'}
                            </span>
                            <span className="text-sm font-bold text-[var(--texto-oscuro)]">
                              {item.apartmentSubtype || item.propertyType} · {item.location}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[var(--arena-suave)] text-[var(--texto-principal)] text-[10px] font-bold uppercase">
                              {item.exclusivityType === 'exclusiva' ? 'Exclusiva' : 'Simple'}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--texto-secundario)] mt-1">
                            Propietario: <strong>{item.ownerName}</strong> · Tel:{' '}
                            <strong>{item.ownerPhone}</strong>
                            {item.ownerEmail ? ` · ${item.ownerEmail}` : ''}
                          </p>
                          {item.kind === 'rental' ? (
                            <p className="text-xs font-extrabold text-[var(--verde)] mt-1">
                              Renta mensual: {item.currency === 'USD' ? 'US$' : 'S/'}{' '}
                              {Number(item.monthlyRent || 0).toLocaleString('en-US')} / mes
                            </p>
                          ) : (
                            <p className="text-xs font-extrabold text-[var(--azul)] mt-1">
                              Precio pretendido: {item.currency === 'USD' ? 'US$' : 'S/'}{' '}
                              {Number(item.estimatedPrice || 0).toLocaleString('en-US')}
                            </p>
                          )}
                        </div>

                        <select
                          value={item.status}
                          onChange={(e) =>
                            void handleUpdateAuthStatus(
                              item,
                              e.target.value as 'pending' | 'reviewing' | 'approved'
                            )
                          }
                          className="px-3 py-1.5 rounded-xl border border-[var(--arena-borde)] bg-white text-xs font-bold text-[var(--texto-oscuro)]"
                        >
                          <option value="pending">Pendiente</option>
                          <option value="reviewing">En revisión</option>
                          <option value="approved">Aprobada</option>
                        </select>
                      </div>

                      {item.notes && (
                        <p className="text-xs text-[var(--texto-secundario)] bg-[var(--arena-clara)] p-3 rounded-xl border border-[var(--arena-borde)]">
                          {item.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                        <span className="text-[11px] text-[var(--texto-secundario)]">
                          {item.fileCount} archivo(s) adjunto(s) · {formatDatePe(item.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleLoadAuthFiles(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-xs font-bold text-[var(--azul)] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>
                            {loadingFilesFor === item.id
                              ? 'Cargando archivos...'
                              : loadedFiles
                              ? `Documentos (${loadedFiles.length})`
                              : 'Ver / Descargar documentos'}
                          </span>
                        </button>
                      </div>

                      {loadedFiles && (
                        <div className="space-y-1.5 pt-2 border-t border-[var(--arena-suave)]">
                          {loadedFiles.length === 0 ? (
                            <p className="text-[11px] text-[var(--texto-secundario)] italic">
                              Los archivos pesados fueron enviados a tu correo ({item.fileNames}).
                            </p>
                          ) : (
                            loadedFiles.map((f) => (
                              <div
                                key={f.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="px-2 py-0.5 rounded-md bg-[var(--azul-claro)] text-[var(--azul)] text-[10px] font-bold shrink-0">
                                    {categoryLabel[f.category] || f.category}
                                  </span>
                                  <span className="font-semibold text-[var(--texto-oscuro)] truncate">{f.fileName}</span>
                                </div>
                                {f.dataUrl ? (
                                  <a
                                    href={f.dataUrl}
                                    download={f.fileName}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--azul)] text-white text-[11px] font-bold hover:bg-[var(--azul-hover)] shrink-0"
                                  >
                                    <Download className="w-3 h-3" />
                                    <span>Descargar</span>
                                  </a>
                                ) : (
                                  <span className="text-[10px] text-[var(--texto-secundario)] shrink-0">Enviado por correo</span>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ==================== h) PRIVACIDAD (LEY 29733 ARCO) ==================== */}
          {activeSection === 'privacidad' && !selectedUser && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 p-5 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-3">
                <h3 className="text-sm font-extrabold text-[var(--azul)]">
                  Seleccionar titular de datos (Ley N° 29733)
                </h3>
                <input
                  type="text"
                  value={privacySearch}
                  onChange={(e) => setPrivacySearch(e.target.value)}
                  placeholder="Buscar por nombre o correo..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[var(--arena-borde)] text-xs"
                />
                <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                  {usersList
                    .filter((u) => {
                      if (!privacySearch.trim()) return true;
                      const q = privacySearch.toLowerCase();
                      return u.displayName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
                    })
                    .map((u) => (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => {
                          setPrivacyTargetUid(u.uid);
                          setPrivacyConfirmText('');
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          privacyTargetUid === u.uid
                            ? 'bg-[var(--terracota-suave)] border-[var(--terracota)]/30 text-[var(--terracota)]'
                            : 'bg-[var(--arena-clara)] border-[var(--arena-borde)] text-[var(--texto-oscuro)] hover:bg-[var(--arena-suave)]'
                        }`}
                      >
                        <div className="font-bold">{u.displayName}</div>
                        <div className="text-[11px] opacity-80">{u.email}</div>
                      </button>
                    ))}
                </div>
              </div>

              <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4">
                {!privacyTargetUser || !privacyStats ? (
                  <div className="py-12 text-center text-xs text-[var(--texto-secundario)]">
                    Selecciona un usuario a la izquierda para revisar y eliminar sus datos personales almacenados en Firestore.
                  </div>
                ) : (
                  <>
                    <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/25">
                      <ShieldAlert className="w-5 h-5 text-[var(--terracota)] shrink-0 mt-0.5" />
                      <div className="text-xs text-[var(--morado)] space-y-1">
                        <div className="font-extrabold">
                          Derecho de Cancelación / Supresión: {privacyTargetUser.displayName}
                        </div>
                        <p>
                          Esta acción eliminará irreversiblemente de Firestore el perfil, favoritos, alertas, búsquedas guardadas, notificaciones, eventos de actividad, solicitudes de búsqueda y opiniones del usuario ({privacyTargetUser.email}).
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)]">
                        <span className="text-[var(--texto-secundario)] block">Eventos de actividad</span>
                        <strong className="text-base tabular-nums text-[var(--texto-oscuro)]">{privacyStats.activities}</strong>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)]">
                        <span className="text-[var(--texto-secundario)] block">Favoritos / Alertas</span>
                        <strong className="text-base tabular-nums text-[var(--texto-oscuro)]">{privacyStats.favorites}</strong>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)]">
                        <span className="text-[var(--texto-secundario)] block">Búsquedas</span>
                        <strong className="text-base tabular-nums text-[var(--texto-oscuro)]">
                          {privacyStats.savedSearches + privacyStats.searches}
                        </strong>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)]">
                        <span className="text-[var(--texto-secundario)] block">Opiniones</span>
                        <strong className="text-base tabular-nums text-[var(--texto-oscuro)]">{privacyStats.opinions}</strong>
                      </div>
                    </div>

                    <div className="pt-2 space-y-3">
                      <label className="block text-xs font-bold text-[var(--texto-principal)]">
                        Escribe <span className="text-[var(--terracota)]">ELIMINAR</span> para confirmar la supresión total en Firestore:
                      </label>
                      <input
                        type="text"
                        value={privacyConfirmText}
                        onChange={(e) => setPrivacyConfirmText(e.target.value)}
                        placeholder="ELIMINAR"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-xs font-bold"
                      />
                      <button
                        type="button"
                        disabled={
                          deletingUserData ||
                          privacyConfirmText.trim().toUpperCase() !== 'ELIMINAR' ||
                          privacyTargetUser.uid === user?.uid
                        }
                        onClick={() => void handleDeleteAllUserData()}
                        className="px-5 py-2.5 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        {deletingUserData ? 'Eliminando datos...' : 'Eliminar todos los datos de este usuario'}
                      </button>
                      <p className="text-[11px] text-[var(--texto-secundario)]">
                        Nota sobre Firebase gratuito (Spark): esto borra todos los documentos e interacciones del usuario en Firestore; el usuario también puede eliminar su credencial desde "Mi perfil → Eliminar mi cuenta", o puedes revocarla en Firebase Console → Authentication → Users.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
