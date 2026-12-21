import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  MessageCircle,
  Bell,
  Heart,
  Search,
  Scale,
  Shield,
  ShieldCheck,
  PlusCircle,
  LogOut,
  User as UserIcon,
  ChevronDown,
} from 'lucide-react';
import { siteData } from '../data/siteData';
import { AgentBrandLogo } from './AgentBrandLogo';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  onOpenSearchModal: () => void;
  onOpenProfileModal: () => void;
  onOpenFavoritesModal: () => void;
  onOpenNotificationsModal: () => void;
  onOpenSavedSearchesModal: () => void;
  onOpenComparerModal: () => void;
  onOpenAdminPanelModal: () => void;
  onOpenPublishPropertyModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSearchModal,
  onOpenProfileModal,
  onOpenFavoritesModal,
  onOpenNotificationsModal,
  onOpenSavedSearchesModal,
  onOpenComparerModal,
  onOpenAdminPanelModal,
  onOpenPublishPropertyModal,
}) => {
  const {
    user,
    profile,
    isAdmin,
    openAuthModal,
    logout,
    favorites,
    unreadNotificationsCount,
    savedSearches,
    compareList,
  } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 80;
      setIsScrolled(scrolled);
      if (!scrolled) {
        setMobileMenuOpen(false);
        setUserDropdownOpen(false);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown and mobile popover on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target) &&
        mobileButtonRef.current &&
        !mobileButtonRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { name: 'Inicio', href: '#inicio' },
    { name: 'Propiedades', href: '#propiedades' },
    { name: 'Servicios', href: '#servicios' },
    { name: 'Sobre mí', href: '#sobre-mi' },
    { name: 'Consejos', href: '#consejos' },
    { name: 'Preguntas frecuentes', href: '#preguntas-frecuentes' },
    { name: 'Contacto', href: '#contacto' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const whatsappUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    'Hola Gonzalo, deseo recibir asesoría sobre una propiedad.'
  )}`;

  const userInitial = (profile?.displayName || user?.email || 'U').charAt(0).toUpperCase();
  const favCount = Object.keys(favorites).length;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 bg-white shadow-xs border-b border-[var(--arena-borde)] py-2.5 sm:py-3 transition-all duration-500 ease-out ${
        isScrolled
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          {/* Logo Brand Zone */}
          <a
            href="#inicio"
            onClick={(e) => handleNavClick(e, '#inicio')}
            className="group shrink-0 transition-opacity hover:opacity-90"
            aria-label="Inicio - Gonzalo Chocano Asesor Inmobiliario"
          >
            <AgentBrandLogo agentName={siteData.agent.name} />
          </a>

          {/* Desktop & Laptop Nav Links */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5 2xl:gap-7 text-xs xl:text-sm font-medium text-[var(--texto-oscuro)]">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="hover:text-[var(--terracota)] transition-colors whitespace-nowrap py-1.5"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Right Header Controls (Auth & Actions) */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* If NOT logged in */}
            {!user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 min-h-[40px] rounded-full text-xs sm:text-sm font-semibold text-[var(--azul)] border border-[var(--azul)] hover:bg-[var(--arena-clara)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Iniciar sesión
                </button>

                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="inline-flex items-center justify-center px-4 py-2 min-h-[40px] rounded-full text-xs sm:text-sm font-semibold text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] transition-colors shadow-xs whitespace-nowrap cursor-pointer"
                >
                  Registrarse
                </button>
              </div>
            ) : (
              /* If LOGGED IN: Exclusive Admin Icon (admin only) + Bell + Avatar Dropdown */
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Exclusive Admin Panel Icon next to Bell (only visible when verified admin is logged in) */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenAdminPanelModal}
                    className="relative inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-full bg-[var(--arena-clara)] text-[var(--azul)] border border-[var(--arena-borde)] hover:bg-[var(--azul)] hover:text-white hover:border-[var(--azul)] transition-colors shadow-2xs cursor-pointer"
                    title="Panel exclusivo de Administrador"
                    aria-label="Abrir Panel exclusivo de Administrador"
                  >
                    <ShieldCheck className="w-5 h-5" />
                  </button>
                )}

                {/* Notification Bell */}
                <button
                  type="button"
                  onClick={onOpenNotificationsModal}
                  className="relative min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full text-[var(--texto-oscuro)] hover:text-[var(--azul)] hover:bg-[var(--arena-clara)] transition-colors cursor-pointer"
                  aria-label="Ver notificaciones"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-[var(--terracota)] text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-xs animate-in zoom-in">
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 p-1 pl-1.5 pr-2 min-h-[42px] rounded-full border border-[var(--arena-borde)] hover:border-[var(--azul)]/40 hover:bg-[var(--arena-clara)] transition-all text-[var(--texto-oscuro)] cursor-pointer"
                    aria-label="Abrir menú de usuario"
                  >
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[var(--azul)] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {userInitial}
                    </div>
                    <span className="hidden md:inline font-semibold text-xs text-[var(--azul)] max-w-[100px] truncate">
                      {profile?.displayName || 'Mi cuenta'}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[var(--arena-borde)] py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      {/* User card in dropdown */}
                      <div className="px-4 py-2.5 border-b border-[var(--arena-borde)]/60 mb-1">
                        <p className="text-xs font-bold text-[var(--azul)] truncate">
                          {profile?.displayName || 'Usuario'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        {isAdmin && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[var(--arena-suave)] text-[var(--azul)] font-bold text-[10px]">
                            Administrador
                          </span>
                        )}
                      </div>

                      {/* Dropdown Items */}
                      <div className="py-1 text-xs font-medium text-[var(--texto-oscuro)]">
                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenProfileModal();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[var(--arena-clara)] hover:text-[var(--azul)] flex items-center gap-2.5 transition-colors cursor-pointer"
                        >
                          <UserIcon className="w-4 h-4 text-[var(--oro)]" />
                          <span>Mi perfil</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenFavoritesModal();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[var(--arena-clara)] hover:text-[var(--azul)] flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Heart className="w-4 h-4 text-[var(--terracota)]" />
                            <span>Mis favoritos</span>
                          </span>
                          {favCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--terracota-suave)] text-[var(--terracota)] font-bold text-[10px]">
                              {favCount}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenNotificationsModal();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[var(--arena-clara)] hover:text-[var(--azul)] flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Bell className="w-4 h-4 text-[var(--oro)]" />
                            <span>Mis alertas</span>
                          </span>
                          {unreadNotificationsCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--terracota-suave)] text-[var(--terracota)] font-bold text-[10px]">
                              {unreadNotificationsCount}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenSavedSearchesModal();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[var(--arena-clara)] hover:text-[var(--azul)] flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Search className="w-4 h-4 text-[var(--oro)]" />
                            <span>Mis búsquedas guardadas</span>
                          </span>
                          {savedSearches.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--arena-suave)] text-[var(--azul)] font-semibold text-[10px]">
                              {savedSearches.length}
                            </span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUserDropdownOpen(false);
                            onOpenComparerModal();
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-[var(--arena-clara)] hover:text-[var(--azul)] flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Scale className="w-4 h-4 text-[var(--oro)]" />
                            <span>Comparar inmuebles</span>
                          </span>
                          {compareList.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--arena-suave)] text-[var(--azul)] font-bold text-[10px]">
                              {compareList.length}
                            </span>
                          )}
                        </button>

                        {/* Admin Panel & Publish links exclusively for Gonzalo's verified email */}
                        {isAdmin && (
                          <div className="pt-1 border-t border-[var(--arena-borde)]/60 mt-1 space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setUserDropdownOpen(false);
                                onOpenPublishPropertyModal();
                              }}
                              className="w-full text-left px-4 py-2 bg-[var(--arena-clara)] hover:bg-[var(--azul)] text-[var(--azul)] hover:text-white font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                            >
                              <span className="flex items-center gap-2.5">
                                <PlusCircle className="w-4 h-4 shrink-0" />
                                <span>Publicar propiedad</span>
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[var(--arena-suave)] text-[var(--azul)] text-[9px] font-extrabold uppercase">
                                Admin
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setUserDropdownOpen(false);
                                onOpenAdminPanelModal();
                              }}
                              className="w-full text-left px-4 py-2 bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Shield className="w-4 h-4 text-[var(--azul)] shrink-0" />
                              <span>Panel de Administrador</span>
                            </button>
                          </div>
                        )}

                        {/* Logout button */}
                        <div className="pt-1 border-t border-[var(--arena-borde)]/60 mt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setUserDropdownOpen(false);
                              logout();
                            }}
                            className="w-full text-left px-4 py-2 text-[var(--terracota)] hover:bg-[var(--terracota-suave)] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Cerrar sesión</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              ref={mobileButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                mobileMenuOpen
                  ? 'bg-[var(--arena-clara)] text-[var(--azul)] ring-1 ring-[var(--arena-borde)]'
                  : 'text-[var(--texto-oscuro)] hover:text-[var(--azul)] hover:bg-[var(--arena-clara)]'
              }`}
              aria-label="Abrir menú"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Floating Popover Menu visually connected to the 3-bars button */}
      {mobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className="lg:hidden absolute top-full left-0 right-0 z-50 pointer-events-none"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-end">
            <div className="pointer-events-auto relative mt-1.5 w-64 sm:w-72 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-[var(--arena-borde)] animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Arrow visually linking to the 3-bars button */}
              <div
                className="absolute -top-1.5 right-4 w-3 h-3 bg-white border-t border-l border-[var(--arena-borde)] rotate-45"
                aria-hidden="true"
              />

              <div className="relative z-10 max-h-[80dvh] overflow-y-auto overscroll-contain p-2.5 flex flex-col space-y-0.5">
                {navLinks.map((link) => (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="px-3 py-2 min-h-[40px] flex items-center text-sm font-medium text-[var(--texto-oscuro)] hover:bg-[var(--azul)] hover:text-white rounded-xl transition-colors"
                  >
                    {link.name}
                  </a>
                ))}

                {/* Mobile Auth actions */}
                <div className="pt-2 mt-1 border-t border-[var(--arena-borde)]/60 flex flex-col gap-1.5">
                  {!user ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openAuthModal('login');
                        }}
                        className="w-full text-center px-3 py-2 text-xs font-semibold text-[var(--azul)] border border-[var(--azul)] rounded-xl hover:bg-[var(--azul)] hover:text-white transition-colors"
                      >
                        Iniciar sesión
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openAuthModal('register');
                        }}
                        className="w-full text-center px-3 py-2 text-xs font-semibold text-white bg-[var(--azul)] rounded-xl hover:bg-[var(--azul-hover)] transition-colors"
                      >
                        Crear cuenta
                      </button>
                    </>
                  ) : (
                    <div className="space-y-1">
                      <div className="px-3 py-1.5 bg-[var(--arena-clara)] rounded-xl mb-1 text-xs">
                        <span className="font-bold text-[var(--azul)] block truncate">{profile?.displayName || 'Usuario'}</span>
                        <span className="text-slate-500 text-[11px] block truncate">{user.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenFavoritesModal();
                        }}
                        className="group w-full text-left px-3 py-2 text-xs font-semibold text-[var(--texto-oscuro)] hover:bg-[var(--azul)] hover:text-white rounded-xl flex items-center justify-between transition-colors"
                      >
                        <span>Mis favoritos</span>
                        <span className="text-[var(--terracota)] group-hover:text-white font-bold">{favCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenNotificationsModal();
                        }}
                        className="group w-full text-left px-3 py-2 text-xs font-semibold text-[var(--texto-oscuro)] hover:bg-[var(--azul)] hover:text-white rounded-xl flex items-center justify-between transition-colors"
                      >
                        <span>Mis alertas</span>
                        {unreadNotificationsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--terracota-suave)] text-[var(--terracota)] group-hover:bg-white/20 group-hover:text-white text-[10px] font-bold">
                            {unreadNotificationsCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onOpenComparerModal();
                        }}
                        className="group w-full text-left px-3 py-2 text-xs font-semibold text-[var(--texto-oscuro)] hover:bg-[var(--azul)] hover:text-white rounded-xl flex items-center justify-between transition-colors"
                      >
                        <span>Comparar inmuebles</span>
                        <span className="text-[var(--azul)] group-hover:text-white font-bold">{compareList.length}</span>
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              onOpenPublishPropertyModal();
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-bold text-white bg-[var(--azul)] hover:bg-[var(--azul-hover)] rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Publicar propiedad (Admin)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              onOpenAdminPanelModal();
                            }}
                            className="w-full text-left px-3 py-2 text-xs font-bold text-[var(--azul)] bg-[var(--arena-clara)] hover:bg-[var(--azul)] hover:text-white rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Panel de Administrador</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3 py-2 text-xs font-semibold text-[var(--terracota)] hover:bg-[var(--terracota)] hover:text-white rounded-xl transition-colors"
                      >
                        Cerrar sesión
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
