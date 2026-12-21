/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { PropertiesSection } from './components/PropertiesSection';
import { ServicesSection } from './components/ServicesSection';
import { WhyChooseMe } from './components/WhyChooseMe';
import { AboutSection } from './components/AboutSection';
import { MortgageCalculator } from './components/MortgageCalculator';
import { ConsejosSection } from './components/ConsejosSection';
import { FaqSection } from './components/FaqSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Scale } from 'lucide-react';

// Lazy-loaded heavy modals & private admin dashboard so initial mobile/PC load is ultra-fast
const AuthModal = lazy(() =>
  import('./components/auth/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const UserProfileModal = lazy(() =>
  import('./components/account/UserProfileModal').then((m) => ({ default: m.UserProfileModal }))
);
const FavoritesModal = lazy(() =>
  import('./components/account/FavoritesModal').then((m) => ({ default: m.FavoritesModal }))
);
const NotificationsModal = lazy(() =>
  import('./components/account/NotificationsModal').then((m) => ({ default: m.NotificationsModal }))
);
const SavedSearchesModal = lazy(() =>
  import('./components/account/SavedSearchesModal').then((m) => ({ default: m.SavedSearchesModal }))
);
const PropertyComparerModal = lazy(() =>
  import('./components/account/PropertyComparerModal').then((m) => ({ default: m.PropertyComparerModal }))
);
const PropertySearchModal = lazy(() =>
  import('./components/PropertySearchModal').then((m) => ({ default: m.PropertySearchModal }))
);
const SellAuthorizationModal = lazy(() =>
  import('./components/SellAuthorizationModal').then((m) => ({ default: m.SellAuthorizationModal }))
);
const RentalAuthorizationModal = lazy(() =>
  import('./components/RentalAuthorizationModal').then((m) => ({ default: m.RentalAuthorizationModal }))
);
const AppraisalGuideModal = lazy(() =>
  import('./components/AppraisalGuideModal').then((m) => ({ default: m.AppraisalGuideModal }))
);
const LegalAdvisoryModal = lazy(() =>
  import('./components/LegalAdvisoryModal').then((m) => ({ default: m.LegalAdvisoryModal }))
);
const FinancingGuideModal = lazy(() =>
  import('./components/FinancingGuideModal').then((m) => ({ default: m.FinancingGuideModal }))
);
const PropertyDetailModal = lazy(() =>
  import('./components/PropertyDetailModal').then((m) => ({ default: m.PropertyDetailModal }))
);
const AdminDashboardPage = lazy(() =>
  import('./components/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

function normalizePathname(path: string): string {
  const cleaned = path.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

function isRestrictedAdminOrPublishPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return (
    lower === '/admin' ||
    lower.startsWith('/admin/') ||
    lower === '/publicar' ||
    lower.startsWith('/publicar/') ||
    lower === '/publish' ||
    lower.startsWith('/publish/') ||
    lower === '/panel' ||
    lower.startsWith('/panel/') ||
    lower === '/nueva-propiedad' ||
    lower.startsWith('/nueva-propiedad/') ||
    lower === '/editar-propiedad' ||
    lower.startsWith('/editar-propiedad/')
  );
}

const PageSpinnerFallback = () => (
  <div className="min-h-screen bg-white flex items-center justify-center">
    <div
      className="w-8 h-8 border-2 border-[var(--arena-borde)] border-t-[var(--azul)] rounded-full animate-spin"
      aria-label="Cargando"
    />
  </div>
);

function MainAppContent() {
  const { user, isAdmin, loading, compareList, properties, openAuthModal, authModalOpen } = useAuth();

  // Client-side path state for private /admin route
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((targetPath: '/' | '/admin') => {
    const search = window.location.search || '';
    if (normalizePathname(window.location.pathname) !== targetPath) {
      window.history.pushState(null, '', `${targetPath}${search}`);
    }
    setCurrentPath(targetPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Silent redirect to / when any unauthorized user hits /admin or publishing routes directly
  useEffect(() => {
    if (!loading && isRestrictedAdminOrPublishPath(currentPath) && !isAdmin) {
      const search = window.location.search || '';
      window.history.replaceState(null, '', `/${search}`);
      setCurrentPath('/');
    } else if (!loading && isRestrictedAdminOrPublishPath(currentPath) && currentPath !== '/admin' && isAdmin) {
      const lower = currentPath.toLowerCase();
      if (lower.startsWith('/publicar') || lower.startsWith('/publish') || lower.startsWith('/nueva-propiedad')) {
        setAdminInitialSection('publicar');
      }
      const search = window.location.search || '';
      window.history.replaceState(null, '', `/admin${search}`);
      setCurrentPath('/admin');
    }
  }, [loading, currentPath, isAdmin]);

  const [adminInitialSection, setAdminInitialSection] = useState<'resumen' | 'publicar'>('resumen');

  // Modals state
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false);
  const [isAppraisalModalOpen, setIsAppraisalModalOpen] = useState(false);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [isFinancingModalOpen, setIsFinancingModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [isSavedSearchesModalOpen, setIsSavedSearchesModalOpen] = useState(false);
  const [isComparerModalOpen, setIsComparerModalOpen] = useState(false);

  // Direct property preview modal (e.g. from favorites, notifications, compare)
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);

  const selectedProperty = selectedPropertyId
    ? properties.find((p) => p.id === selectedPropertyId) || null
    : null;

  const isCheckingAdminRoute = isRestrictedAdminOrPublishPath(currentPath) && loading;
  const isAdminView = currentPath === '/admin' && !loading && isAdmin;

  return (
    <>
      {isCheckingAdminRoute && <PageSpinnerFallback />}

      {isAdminView && (
        <Suspense fallback={<PageSpinnerFallback />}>
          <AdminDashboardPage
            initialSection={adminInitialSection}
            onExitAdmin={() => navigateTo('/')}
          />
        </Suspense>
      )}

      <div
        className={
          isCheckingAdminRoute || isAdminView
            ? 'hidden'
            : 'min-h-screen flex flex-col bg-white text-[var(--texto-oscuro)] font-sans selection:bg-[var(--azul)] selection:text-white antialiased overflow-x-clip'
        }
      >
        {/* Fixed Header with Accounts Integration */}
        <Header
          onOpenSearchModal={() => setIsSearchModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onOpenFavoritesModal={() => setIsFavoritesModalOpen(true)}
          onOpenNotificationsModal={() => setIsNotificationsModalOpen(true)}
          onOpenSavedSearchesModal={() => setIsSavedSearchesModalOpen(true)}
          onOpenComparerModal={() => setIsComparerModalOpen(true)}
          onOpenAdminPanelModal={() => {
            if (!isAdmin) return;
            setAdminInitialSection('resumen');
            navigateTo('/admin');
          }}
          onOpenPublishPropertyModal={() => {
            if (!isAdmin) return;
            setAdminInitialSection('publicar');
            navigateTo('/admin');
          }}
        />

        {/* Main Content Sections */}
        <main className="flex-1">
          {/* 1. Hero / Inicio */}
          <Hero
            onOpenSearchModal={() => setIsSearchModalOpen(true)}
            onOpenAdminPanel={() => navigateTo('/admin')}
          />

          {/* 2. Propiedades Destacadas */}
          <PropertiesSection />

          {/* 3. Servicios Inmobiliarios Integrales */}
          <ServicesSection
            onOpenSearchModal={() => setIsSearchModalOpen(true)}
            onOpenSellModal={() => setIsSellModalOpen(true)}
            onOpenRentalModal={() => setIsRentalModalOpen(true)}
            onOpenAppraisalModal={() => setIsAppraisalModalOpen(true)}
            onOpenLegalModal={() => setIsLegalModalOpen(true)}
            onOpenFinancingModal={() => setIsFinancingModalOpen(true)}
          />

          {/* 4. Por qué elegirme */}
          <WhyChooseMe />

          {/* 5. Sobre mí */}
          <AboutSection />

          {/* 6. Calculadora de Cuota Hipotecaria */}
          <MortgageCalculator />

          {/* 7. Consejos y Artículos Inmobiliarios */}
          <ConsejosSection />

          {/* 8. Preguntas Frecuentes */}
          <FaqSection />

          {/* 9. Testimonios */}
          <TestimonialsSection />

          {/* 10. Contacto */}
          <ContactSection />
        </main>

        {/* 11. Pie de Página */}
        <Footer />

        {/* Floating Property Comparer Quick Bar (when 1+ properties in compare list & user registered) */}
        {user && compareList.length > 0 && (
          <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-30 animate-in slide-in-from-bottom-3 duration-200 pb-[env(safe-area-inset-bottom)]">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  openAuthModal('register', 'Regístrate o inicia sesión para comparar propiedades lado a lado.');
                  return;
                }
                setIsComparerModalOpen(true);
              }}
              className="flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 min-h-[44px] rounded-full bg-[var(--azul)] text-white hover:bg-[var(--rojo)] shadow-xl hover:shadow-2xl transition-all text-xs sm:text-sm font-bold border border-[var(--oro)]/40 active:scale-95 cursor-pointer"
            >
              <Scale className="w-4 h-4 text-[var(--arena)] shrink-0" />
              <span>Comparar ({compareList.length})</span>
            </button>
          </div>
        )}

        {/* Botón flotante de WhatsApp siempre visible */}
        <FloatingWhatsApp />

        {/* Modales de la aplicación cargados bajo demanda */}
        <Suspense fallback={null}>
          {authModalOpen && <AuthModal />}

          {isProfileModalOpen && (
            <UserProfileModal
              isOpen={isProfileModalOpen}
              onClose={() => setIsProfileModalOpen(false)}
            />
          )}

          {isFavoritesModalOpen && (
            <FavoritesModal
              isOpen={isFavoritesModalOpen}
              onClose={() => setIsFavoritesModalOpen(false)}
              onSelectProperty={(id) => setSelectedPropertyId(id)}
            />
          )}

          {isNotificationsModalOpen && (
            <NotificationsModal
              isOpen={isNotificationsModalOpen}
              onClose={() => setIsNotificationsModalOpen(false)}
              onSelectProperty={(id) => setSelectedPropertyId(id)}
            />
          )}

          {isSavedSearchesModalOpen && (
            <SavedSearchesModal
              isOpen={isSavedSearchesModalOpen}
              onClose={() => setIsSavedSearchesModalOpen(false)}
              onApplySearch={() => {
                // Handled via smooth scroll to catalog
              }}
            />
          )}

          {isComparerModalOpen && (
            <PropertyComparerModal
              isOpen={isComparerModalOpen}
              onClose={() => setIsComparerModalOpen(false)}
              onSelectProperty={(id) => setSelectedPropertyId(id)}
            />
          )}

          {isSearchModalOpen && (
            <PropertySearchModal
              isOpen={isSearchModalOpen}
              onClose={() => setIsSearchModalOpen(false)}
            />
          )}

          {isSellModalOpen && (
            <SellAuthorizationModal
              isOpen={isSellModalOpen}
              onClose={() => setIsSellModalOpen(false)}
            />
          )}

          {isRentalModalOpen && (
            <RentalAuthorizationModal
              isOpen={isRentalModalOpen}
              onClose={() => setIsRentalModalOpen(false)}
            />
          )}

          {isAppraisalModalOpen && (
            <AppraisalGuideModal
              isOpen={isAppraisalModalOpen}
              onClose={() => setIsAppraisalModalOpen(false)}
            />
          )}

          {isLegalModalOpen && (
            <LegalAdvisoryModal
              isOpen={isLegalModalOpen}
              onClose={() => setIsLegalModalOpen(false)}
            />
          )}

          {isFinancingModalOpen && (
            <FinancingGuideModal
              isOpen={isFinancingModalOpen}
              onClose={() => setIsFinancingModalOpen(false)}
            />
          )}

          {selectedProperty && (
            <PropertyDetailModal
              property={selectedProperty}
              onClose={() => setSelectedPropertyId(null)}
            />
          )}
        </Suspense>
      </div>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}
