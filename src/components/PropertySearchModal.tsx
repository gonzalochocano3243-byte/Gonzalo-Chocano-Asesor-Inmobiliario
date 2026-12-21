import React, { useState, useEffect, useRef } from 'react';
import { X, Search, MapPin, Check, Loader2, Sparkles, Building, Send, AlertCircle, CheckCircle2, BookmarkPlus } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface PropertySearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PlaceSuggestion {
  name: string;
  secondary: string;
  lat?: number;
  lon?: number;
}

export const PropertySearchModal: React.FC<PropertySearchModalProps> = ({ isOpen, onClose }) => {
  const { user, profile, addSavedSearch, logPropertySearch, logActivity } = useAuth();

  // Form fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+51 ');
  const [email, setEmail] = useState('');
  const [saveSearchAlert, setSaveSearchAlert] = useState(true);
  const [propertyType, setPropertyType] = useState('Departamento');
  const [operation, setOperation] = useState<'Comprar' | 'Alquilar'>('Comprar');
  const [zoneInput, setZoneInput] = useState('');
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lon: number } | null>(null);

  // Budget
  const [currency, setCurrency] = useState<'US$' | 'S/'>('US$');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');

  // Specs
  const [bedrooms, setBedrooms] = useState('Cualquiera');
  const [bathrooms, setBathrooms] = useState('Cualquiera');
  const [approxArea, setApproxArea] = useState('');

  // Extras
  const [extras, setExtras] = useState<string[]>([]);
  const [comments, setComments] = useState('');

  // Suggestions state
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [focusedSuggestionIndex, setFocusedSuggestionIndex] = useState(-1);

  // Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const availableExtras = [
    'Cochera',
    'Ascensor',
    'Balcón o terraza',
    'Mascotas permitidas',
    'Cerca de transporte público',
    'Áreas comunes (Piscina / Gimnasio)',
    'Seguridad 24/7',
  ];

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (profile) {
        if (profile.displayName && !fullName) setFullName(profile.displayName);
        if (profile.phone && phone === '+51 ') setPhone(profile.phone);
        if (profile.email && !email) setEmail(profile.email);
      }
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, profile]);

  // Handle Autocomplete with Photon (Komoot / OpenStreetMap) centered on Peru
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const trimmed = zoneInput.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      setIsLoadingSuggestions(false);
      return;
    }

    setIsLoadingSuggestions(true);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        // Photon API query with Peru center coords (lat -12.0464, lon -77.0428)
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
          trimmed
        )}&limit=5&lat=-12.0464&lon=-77.0428&lang=es`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('Photon response not ok');
        const data = await res.json();

        if (data && data.features && data.features.length > 0) {
          const formatted: PlaceSuggestion[] = data.features.map((item: any) => {
            const props = item.properties || {};
            const coords = item.geometry && item.geometry.coordinates;

            const name = props.name || props.street || props.district || props.city || trimmed;
            const parts = [
              props.district,
              props.city,
              props.state,
              props.country,
            ].filter((p) => p && p !== name);

            return {
              name,
              secondary: parts.join(', ') || 'Perú',
              lat: coords ? coords[1] : undefined,
              lon: coords ? coords[0] : undefined,
            };
          });

          setSuggestions(formatted);
          setShowDropdown(true);
        } else {
          setSuggestions([]);
          setShowDropdown(false);
        }
      } catch (err) {
        console.warn('Error fetching places from Photon:', err);
        setSuggestions([]);
        setShowDropdown(false);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [zoneInput]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = (item: PlaceSuggestion) => {
    const fullText = item.secondary ? `${item.name}, ${item.secondary}` : item.name;
    setZoneInput(fullText);
    if (item.lat !== undefined && item.lon !== undefined) {
      setSelectedCoords({ lat: item.lat, lon: item.lon });
    } else {
      setSelectedCoords(null);
    }
    setShowDropdown(false);
    setFocusedSuggestionIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedSuggestionIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedSuggestionIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      if (focusedSuggestionIndex >= 0 && focusedSuggestionIndex < suggestions.length) {
        e.preventDefault();
        handleSelectSuggestion(suggestions[focusedSuggestionIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const toggleExtra = (item: string) => {
    setExtras((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!fullName.trim()) {
      setErrorMessage('Por favor ingresa tu nombre completo.');
      return;
    }

    if (!phone.trim() || phone.trim() === '+51') {
      setErrorMessage('Por favor ingresa tu número de WhatsApp con código.');
      return;
    }

    setIsSubmitting(true);

    // Compute Google Maps Link
    let mapsLink = '';
    if (selectedCoords) {
      mapsLink = `https://www.google.com/maps/search/?api=1&query=${selectedCoords.lat},${selectedCoords.lon}`;
    } else if (zoneInput.trim()) {
      mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        zoneInput.trim() + ', Perú'
      )}`;
    } else {
      mapsLink = 'No especificada';
    }

    const budgetString =
      minBudget || maxBudget
        ? `${currency} ${minBudget || '0'} - ${maxBudget ? `${currency} ${maxBudget}` : 'Sin límite'}`
        : 'A consultar';

    // WhatsApp structured message
    const waLines = [
      '🏡 *NUEVA BÚSQUEDA DE PROPIEDAD*',
      '--------------------------------',
      `*Cliente:* ${fullName.trim()}`,
      `*Teléfono:* ${phone.trim()}`,
      `*Correo:* ${email.trim() || 'No indicado'}`,
      `*Operación:* ${operation}`,
      `*Tipo de inmueble:* ${propertyType}`,
      `*Zona de interés:* ${zoneInput.trim() || 'Lima / Por definir'}`,
      `*Ver zona en Google Maps:* ${mapsLink}`,
      `*Presupuesto:* ${budgetString}`,
      `*Dormitorios:* ${bedrooms}`,
      `*Baños:* ${bathrooms}`,
      `*Área aprox.:* ${approxArea ? `${approxArea} m²` : 'No especificada'}`,
      `*Extras deseados:* ${extras.length > 0 ? extras.join(', ') : 'Ninguno en particular'}`,
      `*Comentarios:* ${comments.trim() || 'Sin comentarios adicionales'}`,
      '--------------------------------',
      'Enviado desde el formulario web de Gonzalo Chocano · Asesor Inmobiliario',
    ];

    const waText = waLines.join('\n');
    const waUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(waText)}`;

    // Try sending email via FormSubmit AJAX to gonzalochocano3243@gmail.com
    try {
      await fetch(`https://formsubmit.co/ajax/${siteData.agent.email}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `Nueva búsqueda de propiedad - ${fullName.trim()}`,
          Nombre: fullName.trim(),
          'Teléfono / WhatsApp': phone.trim(),
          Correo: email.trim() || 'No indicado',
          Operación: operation,
          'Tipo de propiedad': propertyType,
          'Zona o distrito': zoneInput.trim() || 'No especificada',
          'Ver zona en Google Maps': mapsLink,
          'Presupuesto estimado': budgetString,
          Dormitorios: bedrooms,
          Baños: bathrooms,
          'Área aproximada': approxArea ? `${approxArea} m²` : 'No especificada',
          'Extras deseados': extras.length > 0 ? extras.join(', ') : 'Ninguno',
          'Comentarios adicionales': comments.trim() || 'Ninguno',
        }),
      });
    } catch (err) {
      console.warn('FormSubmit AJAX falló o bloqueado, continuando a WhatsApp:', err);
    }

    const minBudgetNum = minBudget ? parseInt(minBudget.replace(/[^0-9]/g, ''), 10) : undefined;
    const maxBudgetNum = maxBudget ? parseInt(maxBudget.replace(/[^0-9]/g, ''), 10) : undefined;

    logPropertySearch({
      phone: phone.trim(),
      operation,
      propertyType,
      zone: zoneInput.trim() || 'Lima / Por definir',
      mapsUrl: mapsLink,
      currency,
      minBudget: minBudgetNum && !Number.isNaN(minBudgetNum) ? minBudgetNum : undefined,
      maxBudget: maxBudgetNum && !Number.isNaN(maxBudgetNum) ? maxBudgetNum : undefined,
      budgetRange: budgetString,
      bedrooms,
      bathrooms,
      approxArea,
      extras: extras.join(', '),
      comments: comments.trim(),
    });

    logActivity({
      eventType: 'whatsapp_click',
      summary: `Clic en WhatsApp al enviar búsqueda "${propertyType} en ${zoneInput.trim() || 'Lima'}"`,
      section: 'Buscador: Encuentra tu propiedad',
      zone: zoneInput.trim() || 'Lima',
      operation,
      propertyType,
      budgetRange: budgetString,
      bedrooms,
      mapsUrl: mapsLink,
    });

    // Save search to user account if logged in
    if (user && saveSearchAlert) {
      addSavedSearch({
        title: `${propertyType} en ${zoneInput.trim() || 'Lima'} (${operation === 'Comprar' ? 'Venta' : 'Alquiler'})`,
        operation: operation === 'Comprar' ? 'Venta' : 'Alquiler',
        district: zoneInput.trim() || 'Lima',
        propertyType,
        minPrice: minBudgetNum,
        maxPrice: maxBudgetNum,
        bedrooms: bedrooms !== 'Cualquiera' ? parseInt(bedrooms, 10) : undefined,
      });
    }

    // Always open WhatsApp with prefilled message
    window.open(waUrl, '_blank');

    setIsSubmitting(false);
    setIsSubmitted(true);
  };

  const handleResetAndClose = () => {
    setIsSubmitted(false);
    setFullName('');
    setPhone('+51 ');
    setEmail('');
    setZoneInput('');
    setSelectedCoords(null);
    setMinBudget('');
    setMaxBudget('');
    setBedrooms('Cualquiera');
    setBathrooms('Cualquiera');
    setApproxArea('');
    setExtras([]);
    setComments('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-[var(--arena-borde)] overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0">
              <Building className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                Encuentra tu Propiedad Ideal
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Cuéntame qué buscas y recibirás opciones seleccionadas a tu medida
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-full text-slate-400 hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content with Internal Scroll */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6">
          {isSubmitted ? (
            <div className="text-center py-12 animate-in fade-in">
              <div className="w-16 h-16 rounded-full bg-[var(--verde-suave)] text-[var(--verde)] flex items-center justify-center mx-auto mb-4 border border-[var(--verde)]/25">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-2xl font-bold text-[var(--azul)] mb-2">
                ¡Gracias! Recibí tu búsqueda y te contactaré muy pronto.
              </h3>
              <p className="text-slate-600 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                He recibido los parámetros de tu propiedad deseada. También se ha abierto WhatsApp para que podamos coordinar de manera inmediata.
              </p>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-6 py-3 rounded-xl bg-[var(--azul)] text-white font-semibold text-sm hover:bg-[var(--azul-hover)] transition-colors shadow-xs"
              >
                Volver al sitio web
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/30 text-[var(--terracota)] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Personal Data */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Roberto Morales"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+51 987 654 321"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Correo electrónico (opcional)
                </label>
                <input
                  type="email"
                  placeholder="ejemplo@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden transition-all"
                />
              </div>

              {/* Operación & Tipo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Operación *
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Comprar', 'Alquilar'] as const).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => setOperation(op)}
                        className={`py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all border ${
                          operation === op
                            ? 'bg-[var(--azul)] text-white border-[var(--azul)] shadow-xs'
                            : 'bg-white text-slate-600 border-[var(--arena-borde)] hover:border-[var(--azul)]/40'
                        }`}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Tipo de propiedad *
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 bg-white outline-hidden cursor-pointer"
                  >
                    <option value="Departamento">Departamento</option>
                    <option value="Casa">Casa</option>
                    <option value="Terreno">Terreno</option>
                    <option value="Local comercial">Local comercial</option>
                    <option value="Oficina">Oficina</option>
                    <option value="Otro">Otro</option>
                  </select>
                </div>
              </div>

              {/* Zona o distrito con Autocompletado */}
              <div className="relative">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Zona o distrito de interés (con autocompletado)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="w-4 h-4 text-[var(--oro)]" />
                  </div>
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Escribe 3 letras: Ej. Miraflores, San Isidro, Surco..."
                    value={zoneInput}
                    onChange={(e) => {
                      setZoneInput(e.target.value);
                      setSelectedCoords(null);
                    }}
                    onFocus={() => {
                      if (suggestions.length > 0) setShowDropdown(true);
                    }}
                    onKeyDown={handleKeyDown}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden transition-all placeholder:text-slate-400"
                  />
                  {isLoadingSuggestions && (
                    <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--azul)]" />
                    </div>
                  )}
                </div>

                {/* Autocomplete Dropdown */}
                {showDropdown && suggestions.length > 0 && (
                  <div
                    ref={dropdownRef}
                    className="absolute z-30 left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[var(--arena-borde)] overflow-hidden max-h-56 overflow-y-auto animate-in fade-in slide-in-from-top-1"
                  >
                    {suggestions.map((item, index) => (
                      <div
                        key={`${item.name}-${index}`}
                        onClick={() => handleSelectSuggestion(item)}
                        className={`px-4 py-3 cursor-pointer text-left transition-colors border-b border-[var(--arena-borde)]/60 last:border-0 ${
                          focusedSuggestionIndex === index
                            ? 'bg-[var(--arena-clara)] text-[var(--azul)]'
                            : 'hover:bg-[var(--arena-clara)] text-slate-800'
                        }`}
                      >
                        <div className="text-sm font-semibold flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[var(--oro)] shrink-0" />
                          <span>{item.name}</span>
                        </div>
                        {item.secondary && (
                          <div className="text-xs text-slate-500 ml-5.5 mt-0.5 truncate">
                            {item.secondary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[11px] text-slate-400 mt-1">
                  Sugerencias automáticas de lugares en Perú. Si no figura en la lista, puedes escribirlo libremente.
                </p>
              </div>

              {/* Presupuesto */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Rango de Presupuesto
                  </label>
                  <div className="flex items-center gap-1 bg-[var(--arena-suave)] p-0.5 rounded-lg text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setCurrency('US$')}
                      className={`px-2 py-0.5 rounded-md transition-all ${
                        currency === 'US$' ? 'bg-white text-[var(--azul)] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      US$
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency('S/')}
                      className={`px-2 py-0.5 rounded-md transition-all ${
                        currency === 'S/' ? 'bg-white text-[var(--azul)] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      S/
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder={`Mínimo (${currency})`}
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                  />
                  <input
                    type="number"
                    placeholder={`Máximo (${currency})`}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                  />
                </div>
              </div>

              {/* Dormitorios & Baños */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Dormitorios
                  </label>
                  <select
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 bg-white outline-hidden cursor-pointer"
                  >
                    <option value="Cualquiera">Cualquiera</option>
                    <option value="1">1 dormitorio</option>
                    <option value="2">2 dormitorios</option>
                    <option value="3">3 dormitorios</option>
                    <option value="4+">4 o más</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Baños
                  </label>
                  <select
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 bg-white outline-hidden cursor-pointer"
                  >
                    <option value="Cualquiera">Cualquiera</option>
                    <option value="1">1 baño</option>
                    <option value="2">2 baños</option>
                    <option value="3+">3 o más</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Área aprox. (m²)
                  </label>
                  <input
                    type="number"
                    placeholder="Ej. 120"
                    value={approxArea}
                    onChange={(e) => setApproxArea(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                  />
                </div>
              </div>

              {/* Extras deseados */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Extras o comodidades deseadas
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availableExtras.map((item) => {
                    const isChecked = extras.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleExtra(item)}
                        className={`px-3 py-2 rounded-xl text-left text-xs font-medium border flex items-center gap-2 transition-all ${
                          isChecked
                            ? 'bg-[var(--arena-clara)] border-[var(--azul)] text-[var(--azul)]'
                            : 'bg-white border-[var(--arena-borde)] text-slate-600 hover:border-[var(--azul)]/40'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            isChecked
                              ? 'bg-[var(--azul)] border-[var(--azul)] text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span className="truncate">{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Comentarios libres */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Comentarios adicionales o requisitos especiales
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej. Prefiero pisos altos con vista exterior, entrega inmediata..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden placeholder:text-slate-400 resize-none"
                />
              </div>

              {/* Guardar búsqueda y recibir alertas */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveSearchAlert}
                  onChange={(e) => setSaveSearchAlert(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-[var(--azul)] rounded border-slate-300 focus:ring-[var(--azul)]"
                />
                <div className="text-xs">
                  <span className="font-bold text-[var(--azul)] block flex items-center gap-1.5">
                    <BookmarkPlus className="w-3.5 h-3.5 text-[var(--oro)]" />
                    Guardar esta búsqueda y avisarme cuando haya propiedades nuevas
                  </span>
                  <span className="text-slate-500 text-[11px]">
                    {user
                      ? 'Podrás gestionarla en cualquier momento desde "Mis búsquedas guardadas".'
                      : 'Al crear tu cuenta se sincronizará automáticamente para avisarte.'}
                  </span>
                </div>
              </label>

              {/* Submit CTA */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Procesando envío...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Enviar mi búsqueda y abrir WhatsApp</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-slate-400 text-center mt-2">
                  Tus datos se remitirán a gonzalochocano3243@gmail.com y se abrirá WhatsApp con el mensaje estructurado y enlace de ubicación.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
