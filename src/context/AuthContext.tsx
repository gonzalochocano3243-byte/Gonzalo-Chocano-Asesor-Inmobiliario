import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  deleteUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  collectionGroup,
  onSnapshot,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  appleProvider,
  microsoftProvider,
} from '../lib/firebase';
import {
  UserProfile,
  FavoriteItem,
  SavedSearchItem,
  NotificationItem,
  ActivityEventType,
} from '../types/auth';
import { siteData, Property, resolveSiteAssetUrl } from '../data/siteData';

export interface LogActivityInput {
  eventType: ActivityEventType;
  summary: string;
  propertyId?: string;
  propertyTitle?: string;
  section?: string;
  durationSeconds?: number;
  zone?: string;
  operation?: string;
  propertyType?: string;
  budgetRange?: string;
  bedrooms?: string;
  mapsUrl?: string;
  rating?: number;
}

export interface LogPropertySearchInput {
  phone?: string;
  operation: 'Comprar' | 'Alquilar' | 'Venta' | 'Alquiler';
  propertyType: string;
  zone: string;
  mapsUrl: string;
  currency: 'US$' | 'S/' | 'USD' | 'PEN';
  minBudget?: number;
  maxBudget?: number;
  budgetRange: string;
  bedrooms: string;
  bathrooms?: string;
  approxArea?: string;
  extras?: string;
  comments?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  // Auth actions
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (data: {
    email: string;
    pass: string;
    displayName: string;
    phone: string;
    privacyAccepted: boolean;
  }) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithMicrosoft: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  updateUserProfile: (data: { displayName?: string; phone?: string; newPassword?: string }) => Promise<void>;
  deleteUserAccount: () => Promise<void>;
  // Activity tracking (signed-in users only, non-blocking)
  logActivity: (input: LogActivityInput) => void;
  logPropertySearch: (input: LogPropertySearchInput) => void;
  // Favorites
  favorites: Record<string, FavoriteItem>;
  toggleFavorite: (propertyId: string, currentPrice?: number) => Promise<boolean>;
  isFavorite: (propertyId: string) => boolean;
  togglePriceAlert: (propertyId: string, enabled: boolean) => Promise<void>;
  // Saved searches
  savedSearches: SavedSearchItem[];
  addSavedSearch: (search: Omit<SavedSearchItem, 'id' | 'createdAt'>) => Promise<void>;
  removeSavedSearch: (id: string) => Promise<void>;
  // Notifications
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  updateNotificationPreferences: (prefs: { priceChanges: boolean; newProperties: boolean; news: boolean }) => Promise<void>;
  // Property comparison
  compareList: string[];
  addToCompare: (propertyId: string) => void;
  removeFromCompare: (propertyId: string) => void;
  isComparing: (propertyId: string) => boolean;
  clearCompare: () => void;
  // Properties Catalog (Editable by Admin)
  properties: Property[];
  addProperty: (property: Property, options?: { notifySubscribers?: boolean }) => Promise<number>;
  updateProperty: (property: Property) => Promise<number>;
  deleteProperty: (propertyId: string) => Promise<void>;
  // Modals controllers
  authModalOpen: boolean;
  authModalTab: 'login' | 'register';
  authPromptReason: string | null;
  openAuthModal: (initialTab?: 'login' | 'register', reason?: string) => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_EMAIL = 'gonzalochocano3243@gmail.com';
const STORAGE_PREFIX = 'gonzalo_chocano_';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);

  // User sub-data
  const [favorites, setFavorites] = useState<Record<string, FavoriteItem>>({});
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [compareList, setCompareList] = useState<string[]>([]);

  // Normalize any legacy or stored asset URLs to Vite-bundled asset URLs
  const normalizeAssetUrl = (url: string) => resolveSiteAssetUrl(url);

  const isLegacyBundledAsset = (url?: string) => {
    if (!url) return true;
    return [
      'hero_lima_skyline_1794340068656',
      'prop_depa_miraflores_1794340067901',
      'prop_casa_surco_1794340069037',
      'prop_terreno_valle_1794340087967',
      'prop_local_comercial_1794340088437',
      'prop_oficina_san_isidro_1794340069663',
    ].some((stem) => url.includes(stem));
  };

  const resolvePropertyMediaWithDefaults = (prop: Property, baseProp?: Property): Property => {
    if (!baseProp) {
      return {
        ...prop,
        image: normalizeAssetUrl(prop.image),
        gallery: Array.isArray(prop.gallery) ? prop.gallery.map(normalizeAssetUrl) : prop.gallery,
      };
    }
    const useCuratedBaseImage = !prop.image || isLegacyBundledAsset(prop.image);
    const useCuratedBaseGallery =
      !Array.isArray(prop.gallery) ||
      prop.gallery.length === 0 ||
      prop.gallery.every((img) => isLegacyBundledAsset(img));

    return {
      ...prop,
      image: useCuratedBaseImage ? baseProp.image : normalizeAssetUrl(prop.image),
      gallery: useCuratedBaseGallery ? baseProp.gallery : prop.gallery.map(normalizeAssetUrl),
    };
  };

  const REMOVED_LEGACY_PROPERTY_IDS = new Set([
    'prop-1',
    'prop-2',
    'prop-3',
    'prop-4',
    'prop-5',
    'prop-6',
  ]);

  const [properties, setProperties] = useState<Property[]>(() => {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}properties`);
      if (stored) {
        const parsed = JSON.parse(stored) as (Property & { isDeleted?: boolean })[];
        const baseMap = new Map(siteData.properties.map((bp) => [bp.id, bp]));
        const storedMap = new Map(
          parsed
            .filter((p) => !p.isDeleted && !REMOVED_LEGACY_PROPERTY_IDS.has(p.id))
            .map((p) => [p.id, p])
        );

        const mergedBase: Property[] = [];
        const seen = new Set<string>();
        siteData.properties.forEach((baseProp) => {
          seen.add(baseProp.id);
          const cached = storedMap.get(baseProp.id);
          mergedBase.push(
            cached ? resolvePropertyMediaWithDefaults({ ...baseProp, ...cached }, baseProp) : baseProp
          );
        });

        const extraCached = parsed
          .filter((p) => !p.isDeleted && !seen.has(p.id) && !REMOVED_LEGACY_PROPERTY_IDS.has(p.id))
          .map((p) => resolvePropertyMediaWithDefaults(p, baseMap.get(p.id)));
        const firstBasePublishedAt = mergedBase[0]?.publishedAt || '';
        const newerCached = extraCached.filter((p) => (p.publishedAt || '') > firstBasePublishedAt);
        const olderCached = extraCached.filter((p) => (p.publishedAt || '') <= firstBasePublishedAt);
        return [...newerCached, ...mergedBase, ...olderCached];
      }
    } catch {
      // fallback to siteData
    }
    return siteData.properties;
  });

  // Real-time Firestore sync for properties catalog so admin edits reflect globally
  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      unsub = onSnapshot(
        collection(db, 'properties'),
        (snapshot) => {
          if (snapshot.empty) return;
          const remoteMap = new Map<string, Property & { isDeleted?: boolean }>();
          snapshot.forEach((docSnap) => {
            if (REMOVED_LEGACY_PROPERTY_IDS.has(docSnap.id)) return;
            const data = docSnap.data() as Property & { isDeleted?: boolean };
            remoteMap.set(docSnap.id, {
              ...data,
              id: docSnap.id,
              image: normalizeAssetUrl(data.image),
              gallery: Array.isArray(data.gallery) ? data.gallery.map(normalizeAssetUrl) : data.gallery,
            });
          });

          const mergedBase: Property[] = [];
          const seen = new Set<string>();

          siteData.properties.forEach((baseProp) => {
            seen.add(baseProp.id);
            const remote = remoteMap.get(baseProp.id);
            if (remote) {
              if (!remote.isDeleted) {
                mergedBase.push(resolvePropertyMediaWithDefaults({ ...baseProp, ...remote }, baseProp));
              }
            } else {
              mergedBase.push(baseProp);
            }
          });

          const extraRemotes: Property[] = [];
          remoteMap.forEach((remoteProp, id) => {
            if (!seen.has(id) && !remoteProp.isDeleted && !REMOVED_LEGACY_PROPERTY_IDS.has(id)) {
              extraRemotes.push(remoteProp);
            }
          });
          extraRemotes.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
          const firstBasePublishedAt = mergedBase[0]?.publishedAt || '';
          const newerRemotes = extraRemotes.filter((p) => (p.publishedAt || '') > firstBasePublishedAt);
          const olderRemotes = extraRemotes.filter((p) => (p.publishedAt || '') <= firstBasePublishedAt);
          const merged = [...newerRemotes, ...mergedBase, ...olderRemotes];

          setProperties(merged);
          try {
            localStorage.setItem(`${STORAGE_PREFIX}properties`, JSON.stringify(merged));
          } catch {
            // ignore storage limit
          }
        },
        () => {
          // keep local/default catalog on network error
        }
      );
    } catch {
      // ignore
    }
    return () => {
      if (unsub) unsub();
    };
  }, []);

  const openAuthModal = (tab: 'login' | 'register' = 'login', reason?: string) => {
    setAuthModalTab(tab);
    setAuthPromptReason(reason || null);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setAuthPromptReason(null);
  };

  interface LocalRegisteredUser {
    uid: string;
    email: string;
    passHash?: string;
    pass?: string;
    displayName: string;
    phone: string;
  }

  const hashPassword = async (password: string, email: string): Promise<string> => {
    const input = `${email.trim().toLowerCase()}::${password}::gonzalo_chocano_personal_v1`;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `fnv_${(hash >>> 0).toString(16)}`;
  };

  const getLocalRegisteredUsers = (): LocalRegisteredUser[] => {
    try {
      const stored = localStorage.getItem(`${STORAGE_PREFIX}registered_users`);
      const parsed: LocalRegisteredUser[] = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed)
        ? parsed.filter(
            (u) => u.uid !== 'admin_gonzalo_chocano' && u.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
          )
        : [];
    } catch {
      return [];
    }
  };

  const saveLocalRegisteredUser = (newUser: LocalRegisteredUser) => {
    if (newUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) return;
    try {
      const current = getLocalRegisteredUsers();
      const sanitized: LocalRegisteredUser = {
        uid: newUser.uid,
        email: newUser.email,
        passHash: newUser.passHash,
        displayName: newUser.displayName,
        phone: newUser.phone,
      };
      const updated = [
        ...current.filter((u) => u.email.toLowerCase() !== newUser.email.toLowerCase()),
        sanitized,
      ];
      localStorage.setItem(`${STORAGE_PREFIX}registered_users`, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const createMockFirebaseUser = (uid: string, email: string, displayName: string, phone?: string): User => {
    return {
      uid,
      email,
      displayName,
      phoneNumber: phone || null,
      emailVerified: false,
      isAnonymous: false,
      metadata: {},
      providerData: [],
      refreshToken: '',
      tenantId: null,
      delete: async () => {},
      getIdToken: async () => '',
      getIdTokenResult: async () => ({} as any),
      reload: async () => {},
      toJSON: () => ({ uid, email, displayName }),
    } as unknown as User;
  };

  // Silent non-blocking activity logger (ONLY authenticated Firebase users; never unauthenticated visitors)
  const logActivity = useCallback(
    (input: LogActivityInput) => {
      const currentFbUser = auth.currentUser;
      if (!currentFbUser) return;

      void (async () => {
        try {
          const actId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          const resolvedName = (
            profile?.displayName ||
            currentFbUser.displayName ||
            currentFbUser.email?.split('@')[0] ||
            'Usuario'
          ).slice(0, 100);
          const resolvedEmail = (currentFbUser.email || profile?.email || '').slice(0, 120);

          const payload: Record<string, unknown> = {
            userId: currentFbUser.uid.slice(0, 128),
            userName: resolvedName,
            userEmail: resolvedEmail,
            eventType: input.eventType,
            summary: (input.summary || input.eventType).slice(0, 300),
            createdAt: new Date().toISOString().slice(0, 60),
          };

          if (input.propertyId) payload.propertyId = input.propertyId.slice(0, 128);
          if (input.propertyTitle) payload.propertyTitle = input.propertyTitle.slice(0, 180);
          if (input.section) payload.section = input.section.slice(0, 100);
          if (typeof input.durationSeconds === 'number' && !Number.isNaN(input.durationSeconds)) {
            payload.durationSeconds = Math.max(0, Math.min(86400, Math.round(input.durationSeconds)));
          }
          if (input.zone) payload.zone = input.zone.slice(0, 150);
          if (input.operation) payload.operation = input.operation.slice(0, 40);
          if (input.propertyType) payload.propertyType = input.propertyType.slice(0, 60);
          if (input.budgetRange) payload.budgetRange = input.budgetRange.slice(0, 120);
          if (input.bedrooms) payload.bedrooms = input.bedrooms.slice(0, 30);
          if (input.mapsUrl) payload.mapsUrl = input.mapsUrl.slice(0, 300);
          if (typeof input.rating === 'number' && input.rating >= 1 && input.rating <= 5) {
            payload.rating = input.rating;
          }

          await setDoc(doc(db, 'userActivity', actId), payload);
        } catch {
          // Silent fail: never disrupt UX or expose errors to visitors
        }
      })();
    },
    [profile]
  );

  // Silent property search persistence for admin demand analytics (signed-in users only)
  const logPropertySearch = useCallback(
    (input: LogPropertySearchInput) => {
      const currentFbUser = auth.currentUser;
      if (!currentFbUser) return;

      void (async () => {
        try {
          const searchId = `psearch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          const nowIso = new Date().toISOString().slice(0, 60);
          const resolvedName = (
            profile?.displayName ||
            currentFbUser.displayName ||
            currentFbUser.email?.split('@')[0] ||
            'Usuario'
          ).slice(0, 120);
          const resolvedEmail = (currentFbUser.email || profile?.email || '').slice(0, 120);

          const searchDoc: Record<string, unknown> = {
            userId: currentFbUser.uid.slice(0, 128),
            userName: resolvedName,
            userEmail: resolvedEmail,
            operation: input.operation,
            propertyType: input.propertyType.slice(0, 60),
            zone: (input.zone || 'Lima / Por definir').slice(0, 200),
            mapsUrl: (input.mapsUrl || '').slice(0, 350),
            currency: input.currency,
            budgetRange: (input.budgetRange || 'A consultar').slice(0, 120),
            bedrooms: (input.bedrooms || 'Cualquiera').slice(0, 30),
            createdAt: nowIso,
          };

          const cleanPhone = (input.phone || profile?.phone || '').trim();
          if (cleanPhone) searchDoc.phone = cleanPhone.slice(0, 30);
          if (typeof input.minBudget === 'number' && !Number.isNaN(input.minBudget)) {
            searchDoc.minBudget = input.minBudget;
          }
          if (typeof input.maxBudget === 'number' && !Number.isNaN(input.maxBudget)) {
            searchDoc.maxBudget = input.maxBudget;
          }
          if (input.bathrooms) searchDoc.bathrooms = input.bathrooms.slice(0, 30);
          if (input.approxArea) searchDoc.approxArea = input.approxArea.slice(0, 30);
          if (input.extras) searchDoc.extras = input.extras.slice(0, 300);
          if (input.comments) searchDoc.comments = input.comments.slice(0, 500);

          await setDoc(doc(db, 'propertySearches', searchId), searchDoc);

          logActivity({
            eventType: 'property_search',
            summary: `Buscó ${input.propertyType} (${input.operation}) en ${input.zone || 'Lima'} · ${input.budgetRange}`,
            section: 'Encuentra tu propiedad',
            zone: input.zone || 'Lima',
            operation: input.operation,
            propertyType: input.propertyType,
            budgetRange: input.budgetRange,
            bedrooms: input.bedrooms,
            mapsUrl: input.mapsUrl,
          });
        } catch {
          // Silent fail
        }
      })();
    },
    [profile, logActivity]
  );

  // Listen to Firebase Auth state + restore active local session (never for ADMIN_EMAIL)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const isVerifiedAdmin =
          currentUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
          currentUser.emailVerified === true;
        const nowIso = new Date().toISOString();

        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            const resolvedProfile: UserProfile = {
              ...data,
              role: isVerifiedAdmin ? 'admin' : 'client',
              lastLoginAt: nowIso,
            };
            setProfile(resolvedProfile);
            // Update lastLoginAt silently
            try {
              await updateDoc(userDocRef, {
                lastLoginAt: nowIso,
                ...(isVerifiedAdmin && data.role !== 'admin' ? { role: 'admin' } : {}),
              });
            } catch {
              // ignore update permission / offline
            }
          } else {
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              email: (currentUser.email || '').slice(0, 120),
              displayName: (currentUser.displayName || currentUser.email?.split('@')[0] || 'Cliente').slice(0, 100),
              phone: (currentUser.phoneNumber || '').slice(0, 30),
              role: isVerifiedAdmin ? 'admin' : 'client',
              privacyAccepted: true,
              createdAt: nowIso,
              lastLoginAt: nowIso,
              notificationPreferences: {
                priceChanges: true,
                newProperties: true,
                news: true,
              },
            };
            await setDoc(userDocRef, newProfile);
            setProfile(newProfile);
          }
        } catch (err) {
          console.warn('Could not read Firestore profile, using local profile fallback:', err);
          const storedLocal = localStorage.getItem(`${STORAGE_PREFIX}profile_${currentUser.uid}`);
          if (storedLocal) {
            const parsed = JSON.parse(storedLocal) as UserProfile;
            setProfile({
              ...parsed,
              role: isVerifiedAdmin ? 'admin' : 'client',
            });
          } else {
            setProfile({
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || 'Cliente',
              phone: '',
              role: isVerifiedAdmin ? 'admin' : 'client',
              privacyAccepted: true,
              createdAt: nowIso,
              lastLoginAt: nowIso,
            });
          }
        }

        attachUserDataListeners(currentUser.uid);
      } else {
        const sessionRaw = localStorage.getItem(`${STORAGE_PREFIX}session`);
        if (sessionRaw) {
          try {
            const session = JSON.parse(sessionRaw);
            const localUsers = getLocalRegisteredUsers();
            const record = localUsers.find(
              (u) =>
                u.uid === session.uid &&
                u.uid !== 'admin_gonzalo_chocano' &&
                u.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase() &&
                u.email.toLowerCase() === String(session.email || '').toLowerCase()
            );

            if (!record) {
              localStorage.removeItem(`${STORAGE_PREFIX}session`);
              setUser(null);
              setProfile(null);
              setFavorites({});
              setSavedSearches([]);
              setNotifications([]);
              setCompareList([]);
              setLoading(false);
              return;
            }

            const localUser = createMockFirebaseUser(record.uid, record.email, record.displayName, record.phone);
            setUser(localUser);

            const storedProfile = localStorage.getItem(`${STORAGE_PREFIX}profile_${record.uid}`);
            if (storedProfile) {
              const parsedProfile = JSON.parse(storedProfile) as UserProfile;
              setProfile({
                ...parsedProfile,
                role: 'client',
              });
            } else {
              setProfile({
                uid: record.uid,
                email: record.email,
                displayName: record.displayName,
                phone: record.phone || '',
                role: 'client',
                privacyAccepted: true,
                createdAt: new Date().toISOString(),
              });
            }
            attachUserDataListeners(record.uid);
          } catch {
            localStorage.removeItem(`${STORAGE_PREFIX}session`);
            setUser(null);
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
          setFavorites({});
          setSavedSearches([]);
          setNotifications([]);
          setCompareList([]);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const attachUserDataListeners = (uid: string) => {
    try {
      const favsCol = collection(db, 'users', uid, 'favorites');
      onSnapshot(
        favsCol,
        (snapshot) => {
          const map: Record<string, FavoriteItem> = {};
          snapshot.forEach((docSnap) => {
            map[docSnap.id] = docSnap.data() as FavoriteItem;
          });
          setFavorites(map);
        },
        () => {
          loadLocalFavorites(uid);
        }
      );
    } catch {
      loadLocalFavorites(uid);
    }

    try {
      const searchesCol = collection(db, 'users', uid, 'savedSearches');
      onSnapshot(
        searchesCol,
        (snapshot) => {
          const list: SavedSearchItem[] = [];
          snapshot.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as Omit<SavedSearchItem, 'id'>) });
          });
          setSavedSearches(list);
        },
        () => {
          loadLocalSavedSearches(uid);
        }
      );
    } catch {
      loadLocalSavedSearches(uid);
    }

    try {
      const notifsCol = collection(db, 'users', uid, 'notifications');
      onSnapshot(
        notifsCol,
        (snapshot) => {
          const list: NotificationItem[] = [];
          snapshot.forEach((docSnap) => {
            list.push({ id: docSnap.id, ...(docSnap.data() as Omit<NotificationItem, 'id'>) });
          });
          list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setNotifications(list);
        },
        () => {
          loadLocalNotifications(uid);
        }
      );
    } catch {
      loadLocalNotifications(uid);
    }
  };

  const loadLocalFavorites = (uid: string) => {
    try {
      const local = localStorage.getItem(`${STORAGE_PREFIX}favs_${uid}`);
      if (local) setFavorites(JSON.parse(local));
    } catch {
      // ignore
    }
  };

  const loadLocalSavedSearches = (uid: string) => {
    try {
      const local = localStorage.getItem(`${STORAGE_PREFIX}searches_${uid}`);
      if (local) setSavedSearches(JSON.parse(local));
    } catch {
      // ignore
    }
  };

  const loadLocalNotifications = (uid: string) => {
    try {
      const local = localStorage.getItem(`${STORAGE_PREFIX}notifs_${uid}`);
      if (local) setNotifications(JSON.parse(local));
    } catch {
      // ignore
    }
  };

  // Auth Methods
  const loginWithEmail = async (email: string, pass: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass) {
      throw new Error('auth/invalid-credential');
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      if (cleanEmail === ADMIN_EMAIL.toLowerCase() && !cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // ignore rate-limit
        }
        await signOut(auth);
        throw new Error('auth/admin-email-unverified');
      }
      void (async () => {
        try {
          const actId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          await setDoc(doc(db, 'userActivity', actId), {
            userId: cred.user.uid,
            userName: (cred.user.displayName || cleanEmail.split('@')[0]).slice(0, 100),
            userEmail: cleanEmail.slice(0, 120),
            eventType: 'login',
            summary: 'Inicio de sesión con correo electrónico',
            section: 'Autenticación',
            createdAt: new Date().toISOString(),
          });
        } catch {
          // silent
        }
      })();
    } catch (firebaseErr: any) {
      if (firebaseErr?.message === 'auth/admin-email-unverified') {
        throw firebaseErr;
      }

      const errCode = String(firebaseErr?.code || '').toLowerCase();

      // Strictly forbid local bypass for admin email
      if (cleanEmail === ADMIN_EMAIL.toLowerCase()) {
        if (errCode.includes('operation-not-allowed')) {
          throw new Error('auth/admin-use-google');
        }
        throw firebaseErr;
      }

      const canFallbackToLocal =
        errCode.includes('operation-not-allowed') ||
        errCode.includes('network-request-failed') ||
        errCode.includes('user-not-found') ||
        errCode.includes('invalid-credential');

      if (canFallbackToLocal) {
        const localUsers = getLocalRegisteredUsers();
        const existing = localUsers.find((u) => u.email.toLowerCase() === cleanEmail);

        if (existing) {
          const candidateHash = await hashPassword(pass, cleanEmail);
          const isValidPassword = existing.passHash
            ? existing.passHash === candidateHash
            : typeof existing.pass === 'string' && existing.pass === pass;

          if (!isValidPassword) {
            throw new Error('auth/wrong-password');
          }

          if (!existing.passHash) {
            saveLocalRegisteredUser({
              ...existing,
              passHash: candidateHash,
            });
          }

          const localUser = createMockFirebaseUser(existing.uid, existing.email, existing.displayName, existing.phone);
          localStorage.setItem(
            `${STORAGE_PREFIX}session`,
            JSON.stringify({ uid: existing.uid, email: existing.email, displayName: existing.displayName })
          );
          setUser(localUser);

          const storedProfile = localStorage.getItem(`${STORAGE_PREFIX}profile_${existing.uid}`);
          if (storedProfile) {
            const parsedProf = JSON.parse(storedProfile) as UserProfile;
            setProfile({
              ...parsedProf,
              role: 'client',
            });
          } else {
            const newProf: UserProfile = {
              uid: existing.uid,
              email: existing.email,
              displayName: existing.displayName,
              phone: existing.phone || '',
              role: 'client',
              privacyAccepted: true,
              createdAt: new Date().toISOString(),
            };
            setProfile(newProf);
          }
          attachUserDataListeners(existing.uid);
          return;
        }
      }

      if (errCode.includes('wrong-password')) {
        throw firebaseErr;
      }
      if (errCode.includes('user-not-found') || errCode.includes('operation-not-allowed')) {
        throw new Error('auth/user-not-found');
      }
      if (errCode.includes('invalid-credential')) {
        throw firebaseErr;
      }

      throw new Error('auth/user-not-found');
    }
  };

  const registerWithEmail = async ({
    email,
    pass,
    displayName,
    phone,
    privacyAccepted,
  }: {
    email: string;
    pass: string;
    displayName: string;
    phone: string;
    privacyAccepted: boolean;
  }) => {
    const cleanEmail = email.trim();
    const cleanEmailLower = cleanEmail.toLowerCase();

    const existingUsers = getLocalRegisteredUsers();
    if (existingUsers.some((u) => u.email.toLowerCase() === cleanEmailLower)) {
      throw new Error('auth/email-already-in-use');
    }

    let uid = '';
    let firebaseUser: User | null = null;
    let isRealFirebase = false;

    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      firebaseUser = cred.user;
      uid = cred.user.uid;
      isRealFirebase = true;
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // ignore verification email notice failure
      }
    } catch (firebaseErr: any) {
      if (firebaseErr?.code === 'auth/email-already-in-use') {
        throw firebaseErr;
      }
      if (firebaseErr?.code === 'auth/weak-password' || firebaseErr?.code === 'auth/invalid-email') {
        throw firebaseErr;
      }
      if (cleanEmailLower === ADMIN_EMAIL.toLowerCase()) {
        throw new Error('auth/admin-use-google');
      }

      uid = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      firebaseUser = createMockFirebaseUser(uid, cleanEmail, displayName.trim(), phone.trim());
    }

    const passHash = await hashPassword(pass, cleanEmailLower);

    if (!isRealFirebase) {
      saveLocalRegisteredUser({
        uid,
        email: cleanEmail,
        passHash,
        displayName: displayName.trim(),
        phone: phone.trim(),
      });
      localStorage.setItem(
        `${STORAGE_PREFIX}session`,
        JSON.stringify({ uid, email: cleanEmail, displayName: displayName.trim() })
      );
    }

    const nowIso = new Date().toISOString();
    const userProfile: UserProfile = {
      uid,
      email: cleanEmail.slice(0, 120),
      displayName: displayName.trim().slice(0, 100),
      phone: phone.trim().slice(0, 30),
      role: 'client',
      privacyAccepted,
      createdAt: nowIso,
      lastLoginAt: nowIso,
      notificationPreferences: {
        priceChanges: true,
        newProperties: true,
        news: true,
      },
    };

    try {
      await setDoc(doc(db, 'users', uid), userProfile);
    } catch {
      // fallback cached locally
    }

    localStorage.setItem(`${STORAGE_PREFIX}profile_${uid}`, JSON.stringify(userProfile));

    const welcomeNotif: NotificationItem = {
      id: `notif_welcome_${Date.now()}`,
      type: 'welcome',
      title: `¡Bienvenido(a), ${displayName.trim()}!`,
      message:
        'Tu cuenta ha sido creada exitosamente en la plataforma de Gonzalo Chocano. Puedes guardar tus inmuebles favoritos y activar alertas de cambios de precio.',
      read: false,
      createdAt: nowIso,
    };

    const initialNotifs = [welcomeNotif];
    setNotifications(initialNotifs);
    localStorage.setItem(`${STORAGE_PREFIX}notifs_${uid}`, JSON.stringify(initialNotifs));
    try {
      await setDoc(doc(db, 'users', uid, 'notifications', welcomeNotif.id), welcomeNotif);
    } catch {
      // ignore
    }

    if (isRealFirebase) {
      try {
        const actId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await setDoc(doc(db, 'userActivity', actId), {
          userId: uid,
          userName: userProfile.displayName.slice(0, 100),
          userEmail: userProfile.email.slice(0, 120),
          eventType: 'register',
          summary: 'Registro de nueva cuenta con correo electrónico',
          section: 'Autenticación',
          createdAt: nowIso,
        });
      } catch {
        // silent
      }
    }

    setUser(firebaseUser);
    setProfile(userProfile);
    attachUserDataListeners(uid);
  };

  const syncOAuthUserProfile = async (oauthUser: User, providerLabel: string) => {
    const isVerifiedAdmin =
      oauthUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      oauthUser.emailVerified === true;
    const nowIso = new Date().toISOString();
    let isNewAccount = false;

    try {
      const userRef = doc(db, 'users', oauthUser.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        isNewAccount = true;
        const newProfile: UserProfile = {
          uid: oauthUser.uid,
          email: (oauthUser.email || '').slice(0, 120),
          displayName: (oauthUser.displayName || oauthUser.email?.split('@')[0] || 'Cliente').slice(0, 100),
          phone: (oauthUser.phoneNumber || '').slice(0, 30),
          role: isVerifiedAdmin ? 'admin' : 'client',
          privacyAccepted: true,
          createdAt: nowIso,
          lastLoginAt: nowIso,
          notificationPreferences: {
            priceChanges: true,
            newProperties: true,
            news: true,
          },
        };
        await setDoc(userRef, newProfile);
        setProfile(newProfile);
      } else {
        await updateDoc(userRef, {
          lastLoginAt: nowIso,
          ...(isVerifiedAdmin ? { role: 'admin' } : {}),
        });
      }
    } catch (err) {
      console.warn('OAuth login Firestore sync fallback:', err);
    }

    // Silent auth activity log
    try {
      const actId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await setDoc(doc(db, 'userActivity', actId), {
        userId: oauthUser.uid,
        userName: (oauthUser.displayName || oauthUser.email?.split('@')[0] || 'Usuario').slice(0, 100),
        userEmail: (oauthUser.email || '').slice(0, 120),
        eventType: isNewAccount ? 'register' : 'login',
        summary: isNewAccount
          ? `Registro de cuenta vía ${providerLabel}`
          : `Inicio de sesión vía ${providerLabel}`,
        section: 'Autenticación',
        createdAt: nowIso,
      });
    } catch {
      // silent
    }
  };

  const loginWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    await syncOAuthUserProfile(res.user, 'Google');
  };

  const loginWithApple = async () => {
    const res = await signInWithPopup(auth, appleProvider);
    await syncOAuthUserProfile(res.user, 'Apple');
  };

  const loginWithMicrosoft = async () => {
    const res = await signInWithPopup(auth, microsoftProvider);
    await syncOAuthUserProfile(res.user, 'Microsoft');
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    localStorage.removeItem(`${STORAGE_PREFIX}session`);
    setUser(null);
    setProfile(null);
    setFavorites({});
    setSavedSearches([]);
    setNotifications([]);
    setCompareList([]);
  };

  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err: any) {
      const localUsers = getLocalRegisteredUsers();
      const exists = localUsers.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        return;
      }
      throw err;
    }
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const updateUserProfile = async ({
    displayName,
    phone,
    newPassword,
  }: {
    displayName?: string;
    phone?: string;
    newPassword?: string;
  }) => {
    if (!user) throw new Error('Usuario no autenticado');

    if (newPassword && newPassword.length >= 6) {
      try {
        await updatePassword(user, newPassword);
      } catch (e) {
        console.warn('updatePassword error handled:', e);
      }
      try {
        const localUsers = getLocalRegisteredUsers();
        const newHash = await hashPassword(newPassword, user.email || '');
        const updated = localUsers.map((u) =>
          u.uid === user.uid ? { ...u, passHash: newHash, pass: undefined } : u
        );
        localStorage.setItem(`${STORAGE_PREFIX}registered_users`, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }

    if (profile && (displayName !== undefined || phone !== undefined)) {
      const updated: UserProfile = {
        ...profile,
        displayName: displayName !== undefined ? displayName.trim().slice(0, 100) : profile.displayName,
        phone: phone !== undefined ? phone.trim().slice(0, 30) : profile.phone,
      };

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: updated.displayName,
          phone: updated.phone,
        });
      } catch (err) {
        console.warn('Update Firestore profile fallback:', err);
      }
      localStorage.setItem(`${STORAGE_PREFIX}profile_${user.uid}`, JSON.stringify(updated));
      setProfile(updated);
    }
  };

  const deleteUserAccount = async () => {
    if (!user) throw new Error('No hay usuario autenticado');
    const uid = user.uid;

    try {
      const [favSnap, searchSnap, notifSnap] = await Promise.all([
        getDocs(collection(db, 'users', uid, 'favorites')),
        getDocs(collection(db, 'users', uid, 'savedSearches')),
        getDocs(collection(db, 'users', uid, 'notifications')),
      ]);
      await Promise.all([
        ...favSnap.docs.map((d) => deleteDoc(d.ref)),
        ...searchSnap.docs.map((d) => deleteDoc(d.ref)),
        ...notifSnap.docs.map((d) => deleteDoc(d.ref)),
      ]);
      await deleteDoc(doc(db, 'users', uid));
    } catch {
      // proceed
    }

    try {
      await deleteUser(user);
    } catch {
      // proceed
    }

    try {
      const localUsers = getLocalRegisteredUsers();
      const filtered = localUsers.filter((u) => u.uid !== uid);
      localStorage.setItem(`${STORAGE_PREFIX}registered_users`, JSON.stringify(filtered));
      localStorage.removeItem(`${STORAGE_PREFIX}session`);
      localStorage.removeItem(`${STORAGE_PREFIX}profile_${uid}`);
      localStorage.removeItem(`${STORAGE_PREFIX}favs_${uid}`);
      localStorage.removeItem(`${STORAGE_PREFIX}searches_${uid}`);
      localStorage.removeItem(`${STORAGE_PREFIX}notifs_${uid}`);
    } catch {
      // ignore
    }

    setUser(null);
    setProfile(null);
    setFavorites({});
    setSavedSearches([]);
    setNotifications([]);
    setCompareList([]);
  };

  // Favorites Management
  const toggleFavorite = async (propertyId: string, currentPrice?: number): Promise<boolean> => {
    if (!user) {
      openAuthModal('register', 'Regístrate o inicia sesión para guardar propiedades con corazón en tus favoritos.');
      return false;
    }

    const propObj = properties.find((p) => p.id === propertyId);
    const resolvedPrice =
      typeof currentPrice === 'number' && currentPrice > 0
        ? currentPrice
        : propObj
        ? extractPriceNumber(propObj.price)
        : 0;
    const propTitle = propObj?.title || propertyId;

    const exists = !!favorites[propertyId];
    const newFavorites = { ...favorites };

    if (exists) {
      delete newFavorites[propertyId];
      setFavorites(newFavorites);
      updatePropertyFavoritesCount(propertyId, -1);

      try {
        await deleteDoc(doc(db, 'users', user.uid, 'favorites', propertyId));
      } catch {
        localStorage.setItem(`${STORAGE_PREFIX}favs_${user.uid}`, JSON.stringify(newFavorites));
      }

      logActivity({
        eventType: 'favorite_remove',
        summary: `Quitó de favoritos: "${propTitle}"`,
        propertyId,
        propertyTitle: propTitle,
        section: 'Catálogo / Favoritos',
      });
      return false;
    } else {
      const item: FavoriteItem = {
        propertyId,
        addedAt: new Date().toISOString(),
        priceAlert: true,
        lastNotifiedPrice: resolvedPrice,
      };
      newFavorites[propertyId] = item;
      setFavorites(newFavorites);
      updatePropertyFavoritesCount(propertyId, 1);

      try {
        await setDoc(doc(db, 'users', user.uid, 'favorites', propertyId), item);
      } catch {
        localStorage.setItem(`${STORAGE_PREFIX}favs_${user.uid}`, JSON.stringify(newFavorites));
      }

      logActivity({
        eventType: 'favorite_add',
        summary: `Guardó con corazón: "${propTitle}"`,
        propertyId,
        propertyTitle: propTitle,
        section: 'Catálogo / Favoritos',
      });
      return true;
    }
  };

  const isFavorite = (propertyId: string) => {
    return !!favorites[propertyId];
  };

  const togglePriceAlert = async (propertyId: string, enabled: boolean) => {
    if (!user || !favorites[propertyId]) return;

    const propTitle = properties.find((p) => p.id === propertyId)?.title || propertyId;
    const updated = {
      ...favorites,
      [propertyId]: {
        ...favorites[propertyId],
        priceAlert: enabled,
      },
    };
    setFavorites(updated);

    try {
      await updateDoc(doc(db, 'users', user.uid, 'favorites', propertyId), {
        priceAlert: enabled,
      });
    } catch {
      localStorage.setItem(`${STORAGE_PREFIX}favs_${user.uid}`, JSON.stringify(updated));
    }

    logActivity({
      eventType: enabled ? 'price_alert_on' : 'price_alert_off',
      summary: `${enabled ? 'Activó' : 'Desactivó'} alerta de precio en "${propTitle}"`,
      propertyId,
      propertyTitle: propTitle,
      section: 'Alertas de precio',
    });
  };

  const updatePropertyFavoritesCount = (propertyId: string, delta: number) => {
    setProperties((prev) =>
      prev.map((p) => {
        if (p.id === propertyId) {
          return { ...p, features: p.features, _favDelta: delta } as Property;
        }
        return p;
      })
    );
  };

  // Saved Searches
  const addSavedSearch = async (search: Omit<SavedSearchItem, 'id' | 'createdAt'>) => {
    if (!user) {
      openAuthModal('register');
      return;
    }

    const cleanTitle = (search.title || 'Búsqueda guardada').slice(0, 150);
    const newItem: SavedSearchItem = {
      ...search,
      title: cleanTitle,
      district: (search.district || 'Lima').slice(0, 200),
      id: `search_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    const sanitizedPayload: Record<string, unknown> = {
      id: newItem.id,
      title: newItem.title,
      operation: newItem.operation,
      district: newItem.district,
      createdAt: newItem.createdAt,
    };
    if (newItem.propertyType) sanitizedPayload.propertyType = newItem.propertyType.slice(0, 60);
    if (typeof newItem.minPrice === 'number' && !Number.isNaN(newItem.minPrice)) {
      sanitizedPayload.minPrice = newItem.minPrice;
    }
    if (typeof newItem.maxPrice === 'number' && !Number.isNaN(newItem.maxPrice)) {
      sanitizedPayload.maxPrice = newItem.maxPrice;
    }
    if (typeof newItem.bedrooms === 'number' && !Number.isNaN(newItem.bedrooms)) {
      sanitizedPayload.bedrooms = newItem.bedrooms;
    }

    setSavedSearches((prev) => [newItem, ...prev]);

    try {
      await setDoc(doc(db, 'users', user.uid, 'savedSearches', newItem.id), sanitizedPayload);
    } catch {
      // fallback
    }

    logActivity({
      eventType: 'saved_search',
      summary: `Guardó búsqueda: "${cleanTitle}"`,
      section: 'Búsquedas guardadas',
      zone: newItem.district,
      operation: newItem.operation,
      propertyType: newItem.propertyType,
    });
  };

  const removeSavedSearch = async (id: string) => {
    if (!user) return;
    setSavedSearches((prev) => prev.filter((s) => s.id !== id));

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'savedSearches', id));
    } catch {
      // ignore
    }
  };

  // Notifications
  const markNotificationAsRead = async (id: string) => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

    try {
      await updateDoc(doc(db, 'users', user.uid, 'notifications', id), { read: true });
    } catch {
      // ignore
    }
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

    try {
      await Promise.all(
        notifications
          .filter((n) => !n.read)
          .map((n) => updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { read: true }))
      );
    } catch {
      // ignore
    }
  };

  const deleteNotification = async (id: string) => {
    if (!user) return;
    setNotifications((prev) => prev.filter((n) => n.id !== id));

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notifications', id));
    } catch {
      // ignore
    }
  };

  const updateNotificationPreferences = async (prefs: {
    priceChanges: boolean;
    newProperties: boolean;
    news: boolean;
  }) => {
    if (!user || !profile) return;
    const updated = { ...profile, notificationPreferences: prefs };
    setProfile(updated);

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        notificationPreferences: prefs,
      });
    } catch {
      // ignore
    }
  };

  // Property Comparer
  const addToCompare = (propertyId: string) => {
    if (!user) {
      openAuthModal('register', 'Regístrate o inicia sesión para comparar propiedades lado a lado.');
      return;
    }
    if (compareList.includes(propertyId)) return;
    if (compareList.length >= 3) {
      setCompareList([compareList[1], compareList[2], propertyId]);
    } else {
      setCompareList([...compareList, propertyId]);
    }
  };

  const removeFromCompare = (propertyId: string) => {
    setCompareList(compareList.filter((id) => id !== propertyId));
  };

  const isComparing = (propertyId: string) => compareList.includes(propertyId);

  const clearCompare = () => setCompareList([]);

  // Admin access depends exclusively on the verified email token, never on an editable profile field
  const hasVerifiedAdminToken = (): boolean => {
    const current = auth.currentUser;
    return Boolean(
      current &&
        current.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
        current.emailVerified === true
    );
  };

  const isAdmin =
    Boolean(user) &&
    hasVerifiedAdminToken() &&
    user?.uid === auth.currentUser?.uid &&
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    user?.emailVerified === true;

  const sanitizePropertyForFirestore = (prop: Property, extra: Record<string, unknown> = {}) => {
    const cleanDeep = (value: unknown): unknown => {
      if (value === undefined) return undefined;
      if (value === null) return null;
      if (Array.isArray(value)) {
        return value.map(cleanDeep).filter((item) => item !== undefined);
      }
      if (typeof value === 'object') {
        const result: Record<string, unknown> = {};
        Object.entries(value as Record<string, unknown>).forEach(([k, v]) => {
          const cleaned = cleanDeep(v);
          if (cleaned !== undefined) {
            result[k] = cleaned;
          }
        });
        return result;
      }
      return value;
    };

    const sanitized = cleanDeep({ ...prop, ...extra }) as Record<string, unknown>;
    const payloadBytes = new Blob([JSON.stringify(sanitized)]).size;
    if (payloadBytes > 940000) {
      throw new Error(
        'Las fotos superan el límite permitido (940 KB). Reduce la cantidad de fotos subidas o usa enlaces externos.'
      );
    }
    return sanitized;
  };

  const addProperty = async (
    newProp: Property,
    options?: { notifySubscribers?: boolean }
  ): Promise<number> => {
    if (!hasVerifiedAdminToken()) throw new Error('No autorizado');
    const nowIso = new Date().toISOString();
    const enrichedProp: Property = {
      ...newProp,
      publishedAt: newProp.publishedAt || nowIso,
      updatedAt: nowIso,
    };

    const payload = sanitizePropertyForFirestore(enrichedProp, { isDeleted: false });
    await setDoc(doc(db, 'properties', enrichedProp.id), payload);

    const updated = [enrichedProp, ...properties.filter((p) => p.id !== enrichedProp.id)];
    setProperties(updated);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}properties`, JSON.stringify(updated));
    } catch {
      // ignore localStorage quota overflow
    }

    let notifiedCount = 0;
    if (options?.notifySubscribers) {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        const targets: string[] = [];
        usersSnap.forEach((d) => {
          const uData = d.data() as {
            uid?: string;
            notificationPreferences?: { newProperties?: boolean };
          };
          if (d.id !== user?.uid && uData.notificationPreferences?.newProperties !== false) {
            targets.push(d.id);
          }
        });

        await Promise.all(
          targets.map(async (targetUid, idx) => {
            const notifId = `notif_prop_${Date.now()}_${idx}`;
            await setDoc(doc(db, 'users', targetUid, 'notifications', notifId), {
              id: notifId,
              type: 'new_property',
              title: `Nueva propiedad en ${enrichedProp.operation}: ${enrichedProp.district}`.slice(0, 150),
              message: `${enrichedProp.title} (${enrichedProp.propertyType}) disponible por ${enrichedProp.price}.`.slice(
                0,
                500
              ),
              propertyId: enrichedProp.id,
              read: false,
              createdAt: nowIso,
            });
            notifiedCount += 1;
          })
        );
      } catch (err) {
        console.warn('Error notifying new property subscribers:', err);
      }
    }

    return notifiedCount;
  };

  const updateProperty = async (updatedProp: Property): Promise<number> => {
    if (!hasVerifiedAdminToken()) throw new Error('No autorizado');
    const oldProp = properties.find((p) => p.id === updatedProp.id);
    const enrichedProp: Property = {
      ...updatedProp,
      updatedAt: new Date().toISOString(),
    };
    const payload = sanitizePropertyForFirestore(enrichedProp, { isDeleted: false });
    await setDoc(doc(db, 'properties', enrichedProp.id), payload);

    const updatedList = properties.map((p) => (p.id === enrichedProp.id ? enrichedProp : p));
    setProperties(updatedList);
    try {
      localStorage.setItem(`${STORAGE_PREFIX}properties`, JSON.stringify(updatedList));
    } catch {
      // ignore localStorage quota overflow
    }

    let notifiedCount = 0;

    // Trigger automatic in-site price alerts to ALL users with priceAlert == true on this property
    if (oldProp && oldProp.price !== updatedProp.price) {
      const oldPriceNum = extractPriceNumber(oldProp.price);
      const newPriceNum = extractPriceNumber(updatedProp.price);
      const diff = newPriceNum - oldPriceNum;
      const pct = oldPriceNum > 0 ? Math.round((diff / oldPriceNum) * 100) : 0;
      const sign = diff < 0 ? 'Rebaja de' : 'Ajuste de';

      const baseNotifPayload = {
        type: 'price_change' as const,
        title: `Alerta de precio: ${sign} ${Math.abs(pct)}%`.slice(0, 150),
        message: `El inmueble "${updatedProp.title}" cambió de precio: Antes ${oldProp.price} → Ahora ${updatedProp.price}.`.slice(
          0,
          500
        ),
        propertyId: updatedProp.id,
        oldPrice: oldPriceNum,
        newPrice: newPriceNum,
        read: false,
        createdAt: new Date().toISOString(),
      };

      try {
        let targetUids = new Set<string>();
        try {
          const favsSnap = await getDocs(
            query(
              collectionGroup(db, 'favorites'),
              where('propertyId', '==', updatedProp.id),
              where('priceAlert', '==', true)
            )
          );
          favsSnap.forEach((docSnap) => {
            const ownerUid = docSnap.ref.parent.parent?.id;
            if (ownerUid) targetUids.add(ownerUid);
          });
        } catch {
          const allFavsSnap = await getDocs(collectionGroup(db, 'favorites'));
          allFavsSnap.forEach((docSnap) => {
            const data = docSnap.data() as { propertyId?: string; priceAlert?: boolean };
            if (data.propertyId === updatedProp.id && data.priceAlert === true) {
              const ownerUid = docSnap.ref.parent.parent?.id;
              if (ownerUid) targetUids.add(ownerUid);
            }
          });
        }

        await Promise.all(
          Array.from(targetUids).map(async (targetUid) => {
            const notifId = `notif_price_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
            await setDoc(doc(db, 'users', targetUid, 'notifications', notifId), {
              id: notifId,
              ...baseNotifPayload,
            });
            notifiedCount += 1;
          })
        );
      } catch (err) {
        console.warn('Error broadcasting price alerts:', err);
        if (user && favorites[updatedProp.id]?.priceAlert) {
          const notifId = `notif_price_${Date.now()}`;
          try {
            await setDoc(doc(db, 'users', user.uid, 'notifications', notifId), {
              id: notifId,
              ...baseNotifPayload,
            });
            notifiedCount = 1;
          } catch {
            // ignore
          }
        }
      }
    }

    return notifiedCount;
  };

  const deleteProperty = async (propertyId: string) => {
    if (!hasVerifiedAdminToken()) throw new Error('No autorizado');
    const filtered = properties.filter((p) => p.id !== propertyId);
    setProperties(filtered);
    localStorage.setItem(`${STORAGE_PREFIX}properties`, JSON.stringify(filtered));

    const isDefaultProp = siteData.properties.some((p) => p.id === propertyId);
    try {
      if (isDefaultProp) {
        const existingProp = properties.find((p) => p.id === propertyId);
        if (existingProp) {
          await setDoc(doc(db, 'properties', propertyId), {
            ...existingProp,
            isDeleted: true,
          });
        }
      } else {
        await deleteDoc(doc(db, 'properties', propertyId));
      }
    } catch (err) {
      console.warn('Firestore deleteProperty fallback:', err);
    }
  };

  const extractPriceNumber = (priceStr: string | number): number => {
    if (typeof priceStr === 'number') return priceStr;
    const cleaned = priceStr.replace(/[^0-9]/g, '');
    return parseInt(cleaned, 10) || 0;
  };

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        loading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        loginWithApple,
        loginWithMicrosoft,
        logout,
        resetPassword,
        resendVerificationEmail,
        updateUserProfile,
        deleteUserAccount,
        logActivity,
        logPropertySearch,
        favorites,
        toggleFavorite,
        isFavorite,
        togglePriceAlert,
        savedSearches,
        addSavedSearch,
        removeSavedSearch,
        notifications,
        unreadNotificationsCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        deleteNotification,
        updateNotificationPreferences,
        compareList,
        addToCompare,
        removeFromCompare,
        isComparing,
        clearCompare,
        properties,
        addProperty,
        updateProperty,
        deleteProperty,
        authModalOpen,
        authModalTab,
        authPromptReason,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
