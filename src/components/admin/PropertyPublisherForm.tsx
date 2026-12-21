import React, { useState, useMemo, useRef } from 'react';
import {
  Building2,
  Home,
  Trees,
  Store,
  Briefcase,
  Building,
  Warehouse,
  Sparkles,
  Tag,
  Key,
  MapPin,
  Ruler,
  Camera,
  Upload,
  Plus,
  X,
  ArrowLeft,
  ArrowRight,
  Star,
  CheckCircle2,
  Save,
  Bell,
  FileCheck2,
  Video,
  Compass,
  AlertCircle,
  Loader2,
  Wand2,
} from 'lucide-react';
import { Property, NearbyAmenity, siteData } from '../../data/siteData';
import { useAuth } from '../../context/AuthContext';
import { auth } from '../../lib/firebase';

export interface PropertyPublisherFormProps {
  initialProperty?: Property | null;
  onSuccess?: (savedProperty: Property, message: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
}

const PROPERTY_TYPE_OPTIONS: {
  id: string;
  label: string;
  icon: React.ReactNode;
  subtypes: string[];
  suggestedFeatures: string[];
}[] = [
  {
    id: 'Departamento',
    label: 'Departamento',
    icon: <Building2 className="w-4 h-4" />,
    subtypes: [
      'Flat',
      'Dúplex',
      'Tríplex',
      'Penthouse',
      'Minidepartamento / Estudio',
      'Loft',
      'Primer piso con jardín',
    ],
    suggestedFeatures: [
      'Ascensor directo al departamento',
      'Balcón / terraza con vista exterior',
      'Cocina cerrada / abierta con isla de cuarzo',
      'Lavandería independiente',
      'Cuarto y baño de servicio',
      'Gas natural Cálidda instalado',
      'Vigilancia y recepción 24/7',
      'Áreas comunes (SUM, gimnasio, parrilla)',
      'Edificio pet friendly',
      'Aire acondicionado',
    ],
  },
  {
    id: 'Casa',
    label: 'Casa',
    icon: <Home className="w-4 h-4" />,
    subtypes: [
      'Casa urbana',
      'Casa en condominio cerrado',
      'Casa de campo',
      'Casa de playa',
      'Residencia / Chalet',
      'Casa multifamiliar',
    ],
    suggestedFeatures: [
      'Jardín interior amplio',
      'Terraza con zona BBQ',
      'Piscina privada',
      'Sala comedor con doble altura',
      'Estar familiar / Sala de TV',
      'Escritorio / Home office',
      'Cuarto y baño de servicio',
      'Portón eléctrico con control remoto',
      'Cerco eléctrico y cámaras de seguridad',
      'Cisterna y bomba hidroneumática',
    ],
  },
  {
    id: 'Terreno',
    label: 'Terreno',
    icon: <Trees className="w-4 h-4" />,
    subtypes: [
      'Terreno urbano residencial',
      'Terreno comercial en avenida',
      'Terreno en condominio / club',
      'Terreno de playa',
      'Terreno industrial',
      'Terreno agrícola / chacra',
    ],
    suggestedFeatures: [
      'Completamente cercado',
      'Conexiones de agua, desagüe y luz habilitadas',
      'Parámetros urbanísticos para edificio multifamiliar',
      'Ubicado en esquina con doble frente',
      'Pistas asfaltadas y veredas',
      'Frente a parque',
      'Documentación saneada sin cargas ni gravámenes',
      'Acceso directo desde avenida principal',
    ],
  },
  {
    id: 'Local comercial',
    label: 'Local comercial',
    icon: <Store className="w-4 h-4" />,
    subtypes: [
      'Puerta a calle',
      'Esquinero alto tránsito',
      'En galería / centro comercial',
      'Restaurante / Cafetería',
      'Showroom / Tienda por departamento',
      'Farmacia / Minimarket / Clínica',
    ],
    suggestedFeatures: [
      'Puerta a calle con mamparas de vidrio templado',
      'Energía eléctrica trifásica instalada',
      'Pozo a tierra certificado INDECI',
      'Salida de ducto / campana extractora',
      'Zona de carga y descarga',
      'Baños diferenciados + baño para discapacitados',
      'Estacionamiento para clientes en frontis',
      'Apto para licencia municipal de funcionamiento',
    ],
  },
  {
    id: 'Oficina',
    label: 'Oficina',
    icon: <Briefcase className="w-4 h-4" />,
    subtypes: [
      'Oficina implementada lista para usar',
      'Oficina en casco gris',
      'Edificio corporativo Prime',
      'Consultorio médico / odontológico',
      'Piso completo / Planta libre',
      'Estudio profesional / Coworking',
    ],
    suggestedFeatures: [
      'Implementada con pisos, luminarias y drywall',
      'Sala de directorio equipada',
      'Sistema de aire acondicionado central / split',
      'Cableado estructurado de red y fibra óptica',
      'Kitchenette / comedor de personal',
      'Control de acceso biométrico en lobby',
      'Salas de reuniones compartidas y directorio',
      'Grupo electrógeno de respaldo total',
    ],
  },
  {
    id: 'Edificio',
    label: 'Edificio',
    icon: <Building className="w-4 h-4" />,
    subtypes: [
      'Edificio multifamiliar de renta',
      'Edificio corporativo completo',
      'Edificio mixto (comercio + vivienda)',
      'Hotel / Apart-hotel',
    ],
    suggestedFeatures: [
      'Independizado por unidades / pisos',
      'Ascensor(es) operativos con mantenimiento al día',
      'Cisterna de gran capacidad + sistema contra incendios',
      'Estacionamientos en sótano y semisótano',
      'Alta rentabilidad por alquiler mensual',
      'Certificado ITSE / Defensa Civil vigente',
    ],
  },
  {
    id: 'Almacén / Depósito',
    label: 'Almacén',
    icon: <Warehouse className="w-4 h-4" />,
    subtypes: [
      'Almacén logístico',
      'Nave industrial',
      'Taller / Maestranza',
      'Local industrial con oficinas',
    ],
    suggestedFeatures: [
      'Nave con altura libre de techo > 7m',
      'Piso de concreto pulido de alta resistencia',
      'Patio de maniobras para camiones / tráiler',
      'Energía trifásica de media / baja tensión',
      'Portón de ingreso de gran altura',
      'Área administrativa con oficinas y vestidores',
    ],
  },
  {
    id: 'Proyecto',
    label: 'Proyecto',
    icon: <Sparkles className="w-4 h-4" />,
    subtypes: [
      'En planos (Preventa)',
      'En construcción',
      'Entrega inmediata (Estreno)',
      'Loteo / Condominio privado',
    ],
    suggestedFeatures: [
      'Respaldado por banco promotor (Crédito directo)',
      'Exonerado de impuesto de Alcabala',
      'Acabados personalizables en etapa de obra',
      'Lobby de diseño, coworking y rooftop BBQ',
      'Certificación sostenible / Bono MiVivienda Verde',
    ],
  },
];

const DISTRICT_COORDS_PRESETS: { name: string; lat: number; lng: number }[] = [
  { name: 'Miraflores', lat: -12.1211, lng: -77.0297 },
  { name: 'San Isidro', lat: -12.0977, lng: -77.0365 },
  { name: 'Santiago de Surco', lat: -12.1341, lng: -76.9905 },
  { name: 'San Borja', lat: -12.0956, lng: -77.0018 },
  { name: 'Barranco', lat: -12.1449, lng: -77.0218 },
  { name: 'La Molina', lat: -12.0846, lng: -76.9389 },
  { name: 'Magdalena del Mar', lat: -12.0913, lng: -77.0715 },
  { name: 'Jesús María', lat: -12.0764, lng: -77.0493 },
  { name: 'San Miguel', lat: -12.0772, lng: -77.0908 },
  { name: 'Lince', lat: -12.0837, lng: -77.0345 },
  { name: 'Pueblo Libre', lat: -12.0736, lng: -77.0642 },
  { name: 'Surquillo', lat: -12.1149, lng: -77.0145 },
  { name: 'Chorrillos', lat: -12.1743, lng: -77.0189 },
  { name: 'Cieneguilla', lat: -12.1135, lng: -76.8147 },
  { name: 'Asia / Playas del Sur', lat: -12.7852, lng: -76.5778 },
  { name: 'Pachacámac', lat: -12.1921, lng: -76.8602 },
  { name: 'Ate', lat: -12.0265, lng: -76.9178 },
  { name: 'Lurín', lat: -12.2738, lng: -76.8695 },
  { name: 'Arequipa', lat: -16.409, lng: -71.5375 },
  { name: 'Cusco', lat: -13.5319, lng: -71.9675 },
  { name: 'Trujillo', lat: -8.1116, lng: -79.0287 },
  { name: 'Piura', lat: -5.1945, lng: -80.6328 },
];

const ANTIQUITY_OPTIONS = [
  'En planos',
  'En construcción',
  'Estreno',
  '1 a 3 años',
  '3 a 5 años',
  '5 a 10 años',
  '10 a 20 años',
  'Más de 20 años',
];

const CONDITION_OPTIONS = [
  'Estreno',
  'Impecable / Como nuevo',
  'Remodelado',
  'Bueno / Conservado',
  'A remodelar',
  'En casco gris',
];

const LEGAL_STATUS_OPTIONS = [
  'Independizada e inscrita en SUNARP',
  'HR y PU municipales al día',
  'Con hipoteca bancaria (cancelable en firma)',
  'En trámite de independización',
  'Acciones y derechos',
  'Contrato / Minuta',
];

const MAX_GALLERY_PHOTOS = 12;

const PARKING_TYPE_OPTIONS = [
  'Paralela techada',
  'Lineal techada',
  'En sótano',
  'Exterior / Retiro',
  'En condominio / Visitas',
];

function formatPriceString(currency: 'USD' | 'PEN', numericAmount: number, operation: 'Venta' | 'Alquiler'): string {
  if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) return '';
  const formatted = Math.round(numericAmount).toLocaleString('en-US');
  const prefix = currency === 'USD' ? 'US$' : 'S/';
  return operation === 'Alquiler' ? `${prefix} ${formatted} / mes` : `${prefix} ${formatted}`;
}

function parseNumericFromPrice(priceStr?: string): { currency: 'USD' | 'PEN'; amount: string } {
  if (!priceStr) return { currency: 'USD', amount: '' };
  const currency: 'USD' | 'PEN' =
    priceStr.includes('S/') || priceStr.toUpperCase().includes('PEN') ? 'PEN' : 'USD';
  const digits = priceStr.replace(/[^0-9]/g, '');
  return { currency, amount: digits };
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no soportado.'));
      img.onload = () => {
        const MAX_DIM = 1150;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Error procesando imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.76;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 165000 && quality > 0.45) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function extractCoordsFromMapsUrl(input: string): { lat: number; lng: number } | null {
  const atMatch = input.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };

  const qMatch = input.match(/[?&](?:q|query|ll)=(-?\d+\.\d+)[,%2C+\s]+(-?\d+\.\d+)/);
  if (qMatch) return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };

  const pairMatch = input.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
  if (pairMatch) return { lat: parseFloat(pairMatch[1]), lng: parseFloat(pairMatch[2]) };

  return null;
}

export const PropertyPublisherForm: React.FC<PropertyPublisherFormProps> = ({
  initialProperty = null,
  onSuccess,
  onCancel,
  submitLabel,
}) => {
  const { isAdmin, addProperty, updateProperty } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedPrice = parseNumericFromPrice(initialProperty?.price);

  // Core Identity & Operation
  const [operation, setOperation] = useState<'Venta' | 'Alquiler'>(
    initialProperty?.operation || 'Venta'
  );
  const [propertyType, setPropertyType] = useState<string>(
    initialProperty?.propertyType || 'Departamento'
  );
  const [propertySubtype, setPropertySubtype] = useState<string>(
    initialProperty?.propertySubtype || ''
  );
  const [title, setTitle] = useState<string>(initialProperty?.title || '');
  const [featured, setFeatured] = useState<boolean>(initialProperty?.featured ?? true);
  const [status, setStatus] = useState<'disponible' | 'reservada' | 'vendida'>(
    initialProperty?.status || 'disponible'
  );

  // Price & Commercial Terms
  const [currency, setCurrency] = useState<'USD' | 'PEN'>(
    initialProperty?.currency || parsedPrice.currency
  );
  const [numericAmountStr, setNumericAmountStr] = useState<string>(
    initialProperty?.numericPrice ? String(initialProperty.numericPrice) : parsedPrice.amount
  );
  const [customPriceText, setCustomPriceText] = useState<string>(initialProperty?.price || '');
  const [useCustomPriceText, setUseCustomPriceText] = useState<boolean>(false);
  const [negotiable, setNegotiable] = useState<boolean>(
    initialProperty ? Boolean(initialProperty.negotiable) : true
  );
  const [maintenanceEstimated, setMaintenanceEstimated] = useState<string>(
    initialProperty?.maintenanceEstimated || ''
  );

  // Sale-specific fields
  const [financingEligible, setFinancingEligible] = useState<boolean>(
    initialProperty ? Boolean(initialProperty.saleDetails?.financingEligible) : true
  );
  const [alcabalExempt, setAlcabalExempt] = useState<boolean>(
    initialProperty?.saleDetails?.alcabalExempt ?? false
  );
  const [deliveryStatus, setDeliveryStatus] = useState<string>(
    initialProperty ? initialProperty.saleDetails?.deliveryStatus || '' : 'Entrega inmediata'
  );
  const [arbitriosApprox, setArbitriosApprox] = useState<string>(
    initialProperty?.saleDetails?.arbitriosApprox || ''
  );
  const [predialApprox, setPredialApprox] = useState<string>(
    initialProperty?.saleDetails?.predialApprox || ''
  );
  const [legalStatus, setLegalStatus] = useState<string>(
    initialProperty ? initialProperty.legalStatus || '' : 'Independizada e inscrita en SUNARP'
  );

  // Rental-specific fields
  const [guaranteeTerms, setGuaranteeTerms] = useState<string>(
    initialProperty?.rentalDetails?.guaranteeTerms || '2x1 (2 meses garantía + 1 adelanto)'
  );
  const [minLeaseMonths, setMinLeaseMonths] = useState<number>(
    initialProperty?.rentalDetails?.minLeaseMonths || 12
  );
  const [maintenanceIncludes, setMaintenanceIncludes] = useState<string>(
    initialProperty?.rentalDetails?.maintenanceIncludes || 'Agua común, vigilancia 24/7 y limpieza de áreas comunes'
  );
  const [utilitiesIncluded, setUtilitiesIncluded] = useState<string>(
    initialProperty?.rentalDetails?.utilitiesIncluded || 'Luz y agua según consumo; arbitrios a consultar'
  );
  const [availabilityDate, setAvailabilityDate] = useState<string>(
    initialProperty?.rentalDetails?.availabilityDate || 'Disponible de inmediato'
  );
  const [tenantProfile, setTenantProfile] = useState<string>(
    initialProperty?.rentalDetails?.tenantProfile || 'Familias / Ejecutivos / Empresas'
  );
  const [facturable, setFacturable] = useState<string>(
    initialProperty?.rentalDetails?.facturable || 'No aplica (Recibo de arrendamiento SUNAT)'
  );

  // Location & Map
  const [district, setDistrict] = useState<string>(initialProperty?.district || 'Miraflores');
  const [location, setLocation] = useState<string>(initialProperty?.location || '');
  const [referenceAddress, setReferenceAddress] = useState<string>(
    initialProperty?.referenceAddress || ''
  );
  const [floorLevel, setFloorLevel] = useState<string>(initialProperty?.floorLevel || '');
  const [totalFloorsStr, setTotalFloorsStr] = useState<string>(
    initialProperty?.totalFloors ? String(initialProperty.totalFloors) : ''
  );
  const [orientation, setOrientation] = useState<string>(
    initialProperty ? initialProperty.orientation || '' : 'Vista exterior'
  );
  const [latStr, setLatStr] = useState<string>(
    initialProperty?.coords?.lat ? String(initialProperty.coords.lat) : '-12.1211'
  );
  const [lngStr, setLngStr] = useState<string>(
    initialProperty?.coords?.lng ? String(initialProperty.coords.lng) : '-77.0297'
  );
  const [mapsPasteInput, setMapsPasteInput] = useState<string>('');

  // Dimensions & Technical Specs
  const [areaM2Str, setAreaM2Str] = useState<string>(
    initialProperty?.areaM2 ? String(initialProperty.areaM2) : '110'
  );
  const [builtAreaM2Str, setBuiltAreaM2Str] = useState<string>(
    initialProperty?.builtAreaM2 ? String(initialProperty.builtAreaM2) : ''
  );
  const [landAreaM2Str, setLandAreaM2Str] = useState<string>(
    initialProperty?.landAreaM2 ? String(initialProperty.landAreaM2) : ''
  );
  const [frontageMStr, setFrontageMStr] = useState<string>(
    initialProperty?.frontageM ? String(initialProperty.frontageM) : ''
  );
  const [depthMStr, setDepthMStr] = useState<string>(
    initialProperty?.depthM ? String(initialProperty.depthM) : ''
  );
  const [zoning, setZoning] = useState<string>(initialProperty?.zoning || '');
  const [bedroomsStr, setBedroomsStr] = useState<string>(
    typeof initialProperty?.bedrooms === 'number' ? String(initialProperty.bedrooms) : '3'
  );
  const [bathroomsStr, setBathroomsStr] = useState<string>(
    typeof initialProperty?.bathrooms === 'number' ? String(initialProperty.bathrooms) : '2'
  );
  const [halfBathroomsStr, setHalfBathroomsStr] = useState<string>(
    typeof initialProperty?.halfBathrooms === 'number' ? String(initialProperty.halfBathrooms) : ''
  );
  const [parkingSpacesStr, setParkingSpacesStr] = useState<string>(
    typeof initialProperty?.parkingSpaces === 'number' ? String(initialProperty.parkingSpaces) : '1'
  );
  const [parkingType, setParkingType] = useState<string>(
    initialProperty?.parkingType || 'Paralela techada'
  );
  const [storageUnitsStr, setStorageUnitsStr] = useState<string>(
    typeof initialProperty?.storageUnits === 'number' ? String(initialProperty.storageUnits) : ''
  );
  const [antiquity, setAntiquity] = useState<string>(
    initialProperty ? initialProperty.antiquity || '' : 'Estreno'
  );
  const [condition, setCondition] = useState<string>(
    initialProperty ? initialProperty.condition || '' : 'Impecable / Como nuevo'
  );
  const [furnished, setFurnished] = useState<string>(
    initialProperty ? initialProperty.furnished || '' : 'Sin amoblar'
  );
  const [petsAllowed, setPetsAllowed] = useState<string>(
    initialProperty ? initialProperty.petsAllowed || '' : 'Sí'
  );

  // Description, Features & Nearby Amenities
  const [description, setDescription] = useState<string>(initialProperty?.description || '');
  const [features, setFeatures] = useState<string[]>(initialProperty?.features || []);
  const [customFeatureInput, setCustomFeatureInput] = useState<string>('');

  const getInitialAmenityCategory = (catPart: string) => {
    const found = initialProperty?.nearbyAmenities?.find((a) =>
      a.category.toLowerCase().includes(catPart.toLowerCase())
    );
    return found ? found.items.join(', ') : '';
  };

  const [parksNearby, setParksNearby] = useState<string>(getInitialAmenityCategory('parque'));
  const [commerceNearby, setCommerceNearby] = useState<string>(getInitialAmenityCategory('comercio'));
  const [transportNearby, setTransportNearby] = useState<string>(
    getInitialAmenityCategory('conectividad') || getInitialAmenityCategory('transporte')
  );
  const [educationHealthNearby, setEducationHealthNearby] = useState<string>(
    getInitialAmenityCategory('salud') || getInitialAmenityCategory('educación') || getInitialAmenityCategory('colegio')
  );

  // Media Gallery
  const [gallery, setGallery] = useState<string[]>(() => {
    if (initialProperty?.gallery && initialProperty.gallery.length > 0) {
      return initialProperty.gallery;
    }
    if (initialProperty?.image) return [initialProperty.image];
    return [];
  });
  const [imageUrlInput, setImageUrlInput] = useState<string>('');
  const [videoOrTourUrl, setVideoOrTourUrl] = useState<string>(
    initialProperty?.videoOrTourUrl || ''
  );
  const [compressingImages, setCompressingImages] = useState<boolean>(false);

  // Notification toggle on new property publish
  const [notifySubscribers, setNotifySubscribers] = useState<boolean>(false);

  // Form submission feedback
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedTypeConfig = useMemo(
    () =>
      PROPERTY_TYPE_OPTIONS.find((opt) => opt.id === propertyType) || PROPERTY_TYPE_OPTIONS[0],
    [propertyType]
  );

  const resolvedPriceString = useMemo(() => {
    if (useCustomPriceText && customPriceText.trim()) return customPriceText.trim();
    const num = parseFloat(numericAmountStr.replace(/[^0-9.]/g, ''));
    const generated = formatPriceString(currency, num, operation);
    return generated || customPriceText.trim();
  }, [useCustomPriceText, customPriceText, numericAmountStr, currency, operation]);

  // Rough payload KB estimator
  const estimatedPayloadKB = useMemo(() => {
    const chars =
      gallery.reduce((acc, item) => acc + item.length, 0) +
      description.length +
      title.length +
      800;
    return Math.round(chars / 1024);
  }, [gallery, description, title]);

  if (!isAdmin || !auth.currentUser?.emailVerified) {
    return null;
  }

  const handleSelectPropertyType = (newType: string) => {
    setPropertyType(newType);
    if (newType === 'Terreno') {
      setBedroomsStr('0');
      setBathroomsStr('0');
      setParkingSpacesStr('0');
    } else if (newType === 'Local comercial' || newType === 'Oficina' || newType === 'Almacén / Depósito') {
      if (bedroomsStr === '3') setBedroomsStr('2');
    }
  };

  const handleDistrictChange = (val: string) => {
    setDistrict(val);
    const preset = DISTRICT_COORDS_PRESETS.find(
      (d) => d.name.toLowerCase() === val.trim().toLowerCase()
    );
    if (preset) {
      setLatStr(String(preset.lat));
      setLngStr(String(preset.lng));
      if (!location.trim()) {
        setLocation(`${preset.name}, Lima`);
      }
    }
  };

  const handleParseMapsUrl = () => {
    if (!mapsPasteInput.trim()) return;
    const coords = extractCoordsFromMapsUrl(mapsPasteInput);
    if (coords) {
      setLatStr(coords.lat.toFixed(5));
      setLngStr(coords.lng.toFixed(5));
      setMapsPasteInput('');
      setFormError(null);
    } else {
      setFormError('No pudimos detectar latitud/longitud en ese enlace. Pega el link completo de Google Maps o ingresa las coordenadas manualmente.');
    }
  };

  const handleAutoTitle = () => {
    const typeText = propertySubtype.trim() || propertyType;
    const opText = operation === 'Venta' ? 'en Venta' : 'en Alquiler';
    const areaNum = parseFloat(areaM2Str);
    const areaSuffix = !Number.isNaN(areaNum) && areaNum > 0 ? ` (${areaNum} m²)` : '';
    setTitle(`${typeText} ${opText} en ${district || 'Lima'}${areaSuffix}`);
  };

  const handleAutoDescription = () => {
    const typeLabel = (propertySubtype || propertyType).toLowerCase();
    const opPhrase = operation === 'Venta' ? 'en venta' : 'en alquiler';
    const areaVal = areaM2Str ? `${areaM2Str} m²` : 'amplios espacios';
    const bedsNum = parseInt(bedroomsStr, 10);
    const bedsPhrase =
      bedsNum > 0
        ? propertyType === 'Oficina' || propertyType === 'Local comercial'
          ? ` con ${bedsNum} ambientes amplios`
          : ` con ${bedsNum} dormitorios iluminados`
        : '';
    const extraOp =
      operation === 'Venta'
        ? `Documentación saneada (${legalStatus.toLowerCase()}). ${financingEligible ? 'Apto para crédito hipotecario.' : ''}`
        : `Modalidad ${guaranteeTerms}, plazo mínimo de ${minLeaseMonths} meses. ${availabilityDate}.`;

    setDescription(
      `Excelente ${typeLabel} ${opPhrase} ubicado en ${location || district}, con ${areaVal}${bedsPhrase} y acabados de primera calidad. ${
        features.length > 0 ? `Destaca por contar con ${features.slice(0, 3).join(', ').toLowerCase()}. ` : ''
      }${extraOp} Agenda una visita personalizada con Gonzalo Chocano, Asesor Inmobiliario.`
    );
  };

  const handleToggleSuggestedFeature = (feat: string) => {
    setFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const handleAddCustomFeature = () => {
    const trimmed = customFeatureInput.trim();
    if (!trimmed) return;
    if (!features.includes(trimmed)) {
      setFeatures((prev) => [...prev, trimmed]);
    }
    setCustomFeatureInput('');
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFormError(null);

    const remainingSlots = Math.max(0, MAX_GALLERY_PHOTOS - gallery.length);
    if (remainingSlots === 0) {
      setFormError(`Puedes subir hasta ${MAX_GALLERY_PHOTOS} fotos por propiedad.`);
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    setCompressingImages(true);
    try {
      const compressedList: string[] = [];
      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file);
        compressedList.push(dataUrl);
      }
      if (compressedList.length > 0) {
        setGallery((prev) => [...prev, ...compressedList]);
      }
    } catch (err: any) {
      setFormError(err?.message || 'Error al procesar una de las imágenes.');
    } finally {
      setCompressingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('data:')) {
      setFormError('Ingresa una URL válida que empiece con https://');
      return;
    }
    if (gallery.length >= MAX_GALLERY_PHOTOS) {
      setFormError(`Límite máximo de ${MAX_GALLERY_PHOTOS} fotos alcanzado.`);
      return;
    }
    setGallery((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setFormError(null);
  };

  const handleMoveGalleryImage = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= gallery.length) return;
    setGallery((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleSetAsCover = (index: number) => {
    if (index === 0 || index >= gallery.length) return;
    setGallery((prev) => {
      const copy = [...prev];
      const [selected] = copy.splice(index, 1);
      return [selected, ...copy];
    });
  };

  const handleRemoveImage = (index: number) => {
    setGallery((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (
      !isAdmin ||
      !auth.currentUser?.emailVerified ||
      auth.currentUser?.email?.toLowerCase() !== 'gonzalochocano3243@gmail.com'
    ) {
      setFormError('No autorizado.');
      return;
    }

    if (!title.trim()) {
      setFormError('Ingresa el título de la propiedad.');
      return;
    }
    if (!district.trim() || !location.trim()) {
      setFormError('Completa el distrito y la ubicación visible de la propiedad.');
      return;
    }
    if (!resolvedPriceString) {
      setFormError('Ingresa un precio válido para la propiedad.');
      return;
    }
    const parsedArea = parseFloat(areaM2Str);
    if (Number.isNaN(parsedArea) || parsedArea <= 0) {
      setFormError('Ingresa un área total válida en m².');
      return;
    }
    if (gallery.length === 0) {
      setFormError('Agrega al menos 1 foto (puedes subir desde tu dispositivo o pegar un enlace).');
      return;
    }
    if (estimatedPayloadKB > 900) {
      setFormError(
        `Las fotos acumuladas pesan ~${estimatedPayloadKB} KB y superan el límite de 900 KB. Quita 1 o 2 fotos subidas o usa enlaces URL.`
      );
      return;
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);
    const safeCoords = {
      lat: Number.isNaN(lat) ? -12.1211 : lat,
      lng: Number.isNaN(lng) ? -77.0297 : lng,
    };

    const parseOptionalNum = (s: string): number | undefined => {
      const n = parseFloat(s);
      return s.trim() !== '' && !Number.isNaN(n) && n >= 0 ? n : undefined;
    };

    const splitAmenityList = (raw: string) =>
      raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const nearbyAmenities: NearbyAmenity[] = [];
    if (splitAmenityList(parksNearby).length > 0) {
      nearbyAmenities.push({ category: 'Parques y Recreación', items: splitAmenityList(parksNearby) });
    }
    if (splitAmenityList(commerceNearby).length > 0) {
      nearbyAmenities.push({ category: 'Comercio y Gastronomía', items: splitAmenityList(commerceNearby) });
    }
    if (splitAmenityList(transportNearby).length > 0) {
      nearbyAmenities.push({ category: 'Conectividad y Vías', items: splitAmenityList(transportNearby) });
    }
    if (splitAmenityList(educationHealthNearby).length > 0) {
      nearbyAmenities.push({
        category: 'Colegios y Salud',
        items: splitAmenityList(educationHealthNearby),
      });
    }
    if (nearbyAmenities.length === 0) {
      nearbyAmenities.push({
        category: 'Servicios en la zona',
        items: [`Zona céntrica en ${district.trim()}`, 'Comercios y accesos principales cercanos'],
      });
    }

    const numericPriceVal = parseOptionalNum(numericAmountStr.replace(/[^0-9.]/g, ''));

    const propId = initialProperty?.id || `prop_pub_${Date.now()}`;
    const propertyPayload: Property = {
      id: propId,
      title: title.trim(),
      operation,
      propertyType,
      propertySubtype: propertySubtype.trim() || undefined,
      price: resolvedPriceString,
      currency,
      numericPrice: numericPriceVal,
      negotiable,
      location: location.trim(),
      referenceAddress: referenceAddress.trim() || undefined,
      district: district.trim(),
      bedrooms: parseOptionalNum(bedroomsStr),
      bathrooms: parseOptionalNum(bathroomsStr),
      halfBathrooms: parseOptionalNum(halfBathroomsStr),
      areaM2: parsedArea,
      builtAreaM2: parseOptionalNum(builtAreaM2Str),
      landAreaM2: parseOptionalNum(landAreaM2Str),
      terraceAreaM2: initialProperty?.terraceAreaM2,
      frontageM: parseOptionalNum(frontageMStr),
      depthM: parseOptionalNum(depthMStr),
      parkingSpaces: parseOptionalNum(parkingSpacesStr),
      parkingType:
        (parseOptionalNum(parkingSpacesStr) || 0) > 0 && parkingType.trim()
          ? parkingType.trim()
          : undefined,
      storageUnits: parseOptionalNum(storageUnitsStr),
      totalFloors: parseOptionalNum(totalFloorsStr),
      floorLevel: floorLevel.trim() || undefined,
      orientation: orientation.trim() || undefined,
      antiquity: antiquity.trim() || undefined,
      condition: condition.trim() || undefined,
      furnished: propertyType !== 'Terreno' && furnished ? furnished : undefined,
      petsAllowed:
        (propertyType === 'Departamento' || propertyType === 'Casa') && petsAllowed
          ? petsAllowed
          : undefined,
      zoning: zoning.trim() || undefined,
      legalStatus: legalStatus.trim() || undefined,
      maintenanceEstimated: maintenanceEstimated.trim() || undefined,
      videoOrTourUrl: videoOrTourUrl.trim() || undefined,
      featured,
      status,
      tags: initialProperty?.tags
        ? initialProperty.tags.filter((t) => {
            if (t === 'Precio negociable') return negotiable;
            if (t === 'Remodelado') return condition.trim() === 'Remodelado';
            return true;
          })
        : undefined,
      showPricePerM2: initialProperty?.showPricePerM2,
      pricePerM2Basis: initialProperty?.pricePerM2Basis,
      approximateLocation: initialProperty?.approximateLocation,
      mapsUrl: initialProperty?.mapsUrl,
      whatsappMessage: initialProperty?.whatsappMessage,
      adjacentPropertyId: initialProperty?.adjacentPropertyId,
      legalNotice: initialProperty?.legalNotice,
      distribution: initialProperty?.distribution,
      distributionMode: initialProperty?.distributionMode,
      condoFeatures: initialProperty?.condoFeatures,
      image: gallery[0],
      gallery,
      description:
        description.trim() ||
        `${propertySubtype || propertyType} en ${operation.toLowerCase()} en ${district.trim()}.`,
      coords: safeCoords,
      features:
        features.length > 0
          ? features
          : ['Documentación verificada', 'Asesoría inmobiliaria personalizada'],
      nearbyAmenities,
      saleDetails:
        operation === 'Venta' &&
        (!initialProperty ||
          initialProperty.saleDetails ||
          financingEligible ||
          alcabalExempt ||
          deliveryStatus.trim() ||
          arbitriosApprox.trim() ||
          predialApprox.trim())
          ? {
              financingEligible:
                !initialProperty || initialProperty.saleDetails?.financingEligible !== undefined || financingEligible
                  ? financingEligible
                  : undefined,
              alcabalExempt,
              deliveryStatus: deliveryStatus.trim() || undefined,
              arbitriosApprox: arbitriosApprox.trim() || undefined,
              predialApprox: predialApprox.trim() || undefined,
            }
          : undefined,
      rentalDetails:
        operation === 'Alquiler'
          ? {
              guaranteeTerms: guaranteeTerms.trim() || undefined,
              minLeaseMonths,
              maintenanceIncludes: maintenanceIncludes.trim() || undefined,
              utilitiesIncluded: utilitiesIncluded.trim() || undefined,
              availabilityDate: availabilityDate.trim() || undefined,
              tenantProfile: tenantProfile.trim() || undefined,
              facturable: facturable.trim() || undefined,
            }
          : undefined,
      publishedAt: initialProperty?.publishedAt || new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      if (initialProperty) {
        const alertCount = await updateProperty(propertyPayload);
        const msg =
          alertCount > 0
            ? `Propiedad actualizada. Se enviaron ${alertCount} alerta(s) de precio dentro del sitio.`
            : 'Propiedad actualizada correctamente en el catálogo público.';
        onSuccess?.(propertyPayload, msg);
      } else {
        const notifiedCount = await addProperty(propertyPayload, { notifySubscribers });
        const msg =
          notifiedCount > 0
            ? `¡Propiedad publicada! Se notificó dentro del sitio a ${notifiedCount} usuario(s) suscrito(s).`
            : '¡Propiedad publicada en el catálogo público!';
        onSuccess?.(propertyPayload, msg);
      }
    } catch (err: any) {
      setFormError(
        err?.message ||
          'No se pudo publicar la propiedad en Firestore. Verifica tu sesión de administrador y el tamaño de las fotos.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showBedroomsField = propertyType !== 'Terreno';
  const bedroomsLabel =
    propertyType === 'Oficina' || propertyType === 'Local comercial' || propertyType === 'Almacén / Depósito'
      ? 'Ambientes / Privados'
      : 'Dormitorios';

  if (
    !isAdmin ||
    !auth.currentUser?.emailVerified ||
    auth.currentUser?.email?.toLowerCase() !== 'gonzalochocano3243@gmail.com'
  ) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div className="p-3.5 rounded-2xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/25 text-[var(--terracota)] text-xs sm:text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[var(--terracota)] shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* APARTADO 1: OPERACIÓN Y TIPO DE PROPIEDAD */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--arena-borde)]">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[var(--azul)] text-white text-xs font-extrabold flex items-center justify-center">
              1
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
                Operación y Tipo de Inmueble
              </h3>
              <p className="text-[11px] text-[var(--texto-secundario)]">
                Selecciona si deseas vender o alquilar y la categoría exacta del inmueble.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-xl bg-[var(--oro-suave)] border border-[var(--arena)] text-xs font-bold text-[var(--azul)]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-4 h-4 accent-[var(--azul)] rounded-xs"
            />
            <Star className="w-3.5 h-3.5 text-[var(--oro)] fill-[var(--oro)]" />
            <span>Destacada</span>
          </label>
        </div>

        {/* Venta vs Alquiler Selector */}
        <div>
          <span className="block text-xs font-bold text-[var(--azul)] mb-2">
            Modalidad de publicación *
          </span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setOperation('Venta')}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                operation === 'Venta'
                  ? 'border-[var(--azul)] bg-[var(--azul-claro)] shadow-xs'
                  : 'border-[var(--arena-borde)] hover:border-[var(--arena)] bg-white'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  operation === 'Venta' ? 'bg-[var(--azul)] text-white' : 'bg-[var(--arena-suave)] text-[var(--azul)]'
                }`}
              >
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--azul)]">Vender</div>
                <div className="text-[11px] text-[var(--texto-secundario)]">Propiedad en Venta</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setOperation('Alquiler')}
              className={`p-3.5 rounded-2xl border-2 text-left transition-all flex items-center gap-3 cursor-pointer ${
                operation === 'Alquiler'
                  ? 'border-[var(--verde)] bg-[var(--verde-suave)] shadow-xs'
                  : 'border-[var(--arena-borde)] hover:border-[var(--arena)] bg-white'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  operation === 'Alquiler' ? 'bg-[var(--verde)] text-white' : 'bg-[var(--arena-suave)] text-[var(--azul)]'
                }`}
              >
                <Key className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--azul)]">Alquilar</div>
                <div className="text-[11px] text-[var(--texto-secundario)]">Renta mensual / Alquiler</div>
              </div>
            </button>
          </div>
        </div>

        {/* Estado comercial Selector */}
        <div>
          <span className="block text-xs font-bold text-[var(--azul)] mb-2">
            Estado de la propiedad *
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'disponible',
                  label: 'Disponible',
                  desc: 'Activa para visitas',
                  activeClass: 'border-[var(--verde)] bg-[var(--verde-suave)] text-[var(--verde)] shadow-xs',
                },
                {
                  id: 'reservada',
                  label: 'Reservada',
                  desc: 'Separación en curso',
                  activeClass: 'border-[var(--terracota)] bg-[var(--terracota-suave)] text-[var(--terracota)] shadow-xs',
                },
                {
                  id: 'vendida',
                  label: 'Vendida',
                  desc: 'Operación cerrada',
                  activeClass: 'border-[var(--rojo)] bg-[var(--rojo)]/10 text-[var(--rojo)] shadow-xs',
                },
              ] as const
            ).map((opt) => {
              const active = status === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatus(opt.id)}
                  className={`px-3 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    active
                      ? opt.activeClass
                      : 'border-[var(--arena-borde)] bg-white text-[var(--azul)] hover:border-[var(--arena)]'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-extrabold leading-tight">{opt.label}</div>
                  <div className="text-[10px] sm:text-[11px] text-[var(--texto-secundario)] mt-0.5 leading-tight">
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Property Type Grid */}
        <div>
          <span className="block text-xs font-bold text-[var(--azul)] mb-2">
            Tipo de propiedad *
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PROPERTY_TYPE_OPTIONS.map((opt) => {
              const active = propertyType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectPropertyType(opt.id)}
                  className={`px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--azul)] text-white border-[var(--azul)] shadow-xs'
                      : 'bg-[var(--arena-clara)] text-[var(--azul)] border-[var(--arena-borde)] hover:border-[var(--azul)]/50 hover:bg-white'
                  }`}
                >
                  <span className="shrink-0">{opt.icon}</span>
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subtype chips + custom subtype */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[var(--azul)]">
            Subtipo o formato específico ({propertyType})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {selectedTypeConfig.subtypes.map((sub) => {
              const active = propertySubtype === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setPropertySubtype(active ? '' : sub)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--azul-claro)] border-[var(--azul)] text-[var(--azul)]'
                      : 'bg-white border-[var(--arena-borde)] text-[var(--texto-secundario)] hover:border-[var(--arena)]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={propertySubtype}
            onChange={(e) => setPropertySubtype(e.target.value)}
            placeholder="O escribe un subtipo personalizado (ej. Penthouse dúplex con vista al golf)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
          />
        </div>

        {/* Title */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="text-xs font-bold text-[var(--azul)]">
              Título atractivo del anuncio *
            </label>
            <button
              type="button"
              onClick={handleAutoTitle}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--terracota)] hover:text-[var(--terracota-hover)] hover:underline cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>Sugerir título</span>
            </button>
          </div>
          <input
            type="text"
            required
            maxLength={150}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Ej. ${propertySubtype || propertyType} ${operation === 'Venta' ? 'en Venta' : 'en Alquiler'} en ${district}`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
          />
        </div>
      </section>

      {/* APARTADO 2: PRECIO Y CONDICIONES ESPECÍFICAS DE VENTA O ALQUILER */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--arena-borde)]">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-lg text-white text-xs font-extrabold flex items-center justify-center ${
                operation === 'Venta' ? 'bg-[var(--azul)]' : 'bg-[var(--verde)]'
              }`}
            >
              2
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
                Precio y Condiciones de {operation}
              </h3>
              <p className="text-[11px] text-[var(--texto-secundario)]">
                {operation === 'Venta'
                  ? 'Define precio, financiamiento hipotecario, alcabala y situación registral SUNARP.'
                  : 'Define renta mensual, garantía, plazo mínimo, mantenimiento e impuestos.'}
              </p>
            </div>
          </div>

          {resolvedPriceString && (
            <div className="px-3 py-1.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena)] text-xs sm:text-sm font-extrabold text-[var(--azul)]">
              {resolvedPriceString}
            </div>
          )}
        </div>

        {/* Currency & Amount */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Moneda *</label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--arena-suave)] rounded-xl">
              {(['USD', 'PEN'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={`py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    currency === curr
                      ? 'bg-white text-[var(--azul)] shadow-xs'
                      : 'text-[var(--texto-secundario)] hover:text-[var(--azul)]'
                  }`}
                >
                  {curr === 'USD' ? 'US$ Dólares' : 'S/ Soles'}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              {operation === 'Venta' ? 'Precio de venta *' : 'Renta mensual *'}
            </label>
            <input
              type="number"
              min={1}
              required={!useCustomPriceText}
              value={numericAmountStr}
              onChange={(e) => {
                setUseCustomPriceText(false);
                setNumericAmountStr(e.target.value);
              }}
              placeholder={operation === 'Venta' ? 'Ej. 285000' : 'Ej. 3800'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena)] bg-[var(--arena-clara)] text-base sm:text-sm font-extrabold text-[var(--azul)] focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
            />
          </div>

          <div className="sm:col-span-4 flex flex-col gap-2">
            <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-[var(--arena-clara)] text-xs font-bold text-[var(--azul)] cursor-pointer">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                className="w-4 h-4 accent-[var(--azul)]"
              />
              <span>Precio negociable / conversable</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--texto-secundario)] cursor-pointer">
            <input
              type="checkbox"
              checked={useCustomPriceText}
              onChange={(e) => setUseCustomPriceText(e.target.checked)}
              className="accent-[var(--azul)]"
            />
            <span>Personalizar texto exacto del precio (ej. &quot;US$ 1,200 + IGV / mes&quot; o &quot;Desde US$ 145,000&quot;)</span>
          </label>
          {useCustomPriceText && (
            <input
              type="text"
              value={customPriceText}
              onChange={(e) => setCustomPriceText(e.target.value)}
              placeholder="Ej. US$ 2,400 + IGV / mes"
              className="w-full px-3.5 py-2 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm font-bold text-[var(--azul)]"
            />
          )}
        </div>

        {/* Specific Fields for VENTA */}
        {operation === 'Venta' && (
          <div className="p-4 rounded-2xl bg-[var(--azul-claro)]/60 border border-[var(--arena-borde)] space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)] flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[var(--oro)]" />
              <span>Detalles específicos para Venta</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                  Situación legal y registral
                </label>
                <select
                  value={legalStatus}
                  onChange={(e) => setLegalStatus(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
                >
                  {legalStatus === '' && <option value="">Sin especificar</option>}
                  {LEGAL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                  Estado de entrega
                </label>
                <input
                  type="text"
                  value={deliveryStatus}
                  onChange={(e) => setDeliveryStatus(e.target.value)}
                  placeholder="Ej. Entrega inmediata / Diciembre 2026"
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                  Mantenimiento mensual aprox.
                </label>
                <input
                  type="text"
                  value={maintenanceEstimated}
                  onChange={(e) => setMaintenanceEstimated(e.target.value)}
                  placeholder="Ej. S/ 450 / mes (incluye agua)"
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                    Arbitrios aprox.
                  </label>
                  <input
                    type="text"
                    value={arbitriosApprox}
                    onChange={(e) => setArbitriosApprox(e.target.value)}
                    placeholder="Ej. S/ 120 / mes"
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                    Predial anual
                  </label>
                  <input
                    type="text"
                    value={predialApprox}
                    onChange={(e) => setPredialApprox(e.target.value)}
                    placeholder="Ej. S/ 1,400 / año"
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[var(--arena-borde)] text-xs font-bold text-[var(--azul)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={financingEligible}
                  onChange={(e) => setFinancingEligible(e.target.checked)}
                  className="w-4 h-4 accent-[var(--azul)]"
                />
                <span>Apto para crédito hipotecario (Bancos)</span>
              </label>

              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[var(--arena-borde)] text-xs font-bold text-[var(--azul)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={alcabalExempt}
                  onChange={(e) => setAlcabalExempt(e.target.checked)}
                  className="w-4 h-4 accent-[var(--azul)]"
                />
                <span>Exonerado de Alcabala (Primera venta / Estreno)</span>
              </label>
            </div>
          </div>
        )}

        {/* Specific Fields for ALQUILER */}
        {operation === 'Alquiler' && (
          <div className="p-4 rounded-2xl bg-[var(--verde-suave)]/70 border border-[var(--verde)]/25 space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--verde)] flex items-center gap-1.5">
              <Key className="w-4 h-4" />
              <span>Condiciones específicas para Alquiler</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Modalidad de garantía y adelanto
                </label>
                <select
                  value={guaranteeTerms}
                  onChange={(e) => setGuaranteeTerms(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                >
                  <option value="2x1 (2 meses garantía + 1 adelanto)">2x1 (2 garantía + 1 adelanto)</option>
                  <option value="1x1 (1 mes garantía + 1 adelanto)">1x1 (1 garantía + 1 adelanto)</option>
                  <option value="2x2 (2 meses garantía + 2 adelanto)">2x2 (2 garantía + 2 adelanto)</option>
                  <option value="A negociar según perfil">A negociar según perfil</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Plazo mínimo de contrato
                </label>
                <select
                  value={minLeaseMonths}
                  onChange={(e) => setMinLeaseMonths(parseInt(e.target.value, 10))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                >
                  <option value={6}>6 meses</option>
                  <option value={12}>12 meses (1 año)</option>
                  <option value={24}>24 meses (2 años)</option>
                  <option value={36}>36 meses (3 años o más)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Disponibilidad
                </label>
                <input
                  type="text"
                  value={availabilityDate}
                  onChange={(e) => setAvailabilityDate(e.target.value)}
                  placeholder="Ej. Disponible de inmediato"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mantenimiento mensual
                </label>
                <input
                  type="text"
                  value={maintenanceEstimated}
                  onChange={(e) => setMaintenanceEstimated(e.target.value)}
                  placeholder="Ej. S/ 380 / mes (o Incluido)"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ¿Qué incluye el mantenimiento?
                </label>
                <input
                  type="text"
                  value={maintenanceIncludes}
                  onChange={(e) => setMaintenanceIncludes(e.target.value)}
                  placeholder="Ej. Agua común, vigilancia 24/7, limpieza"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Servicios y arbitrios
                </label>
                <input
                  type="text"
                  value={utilitiesIncluded}
                  onChange={(e) => setUtilitiesIncluded(e.target.value)}
                  placeholder="Ej. Luz independiente, arbitrios incluidos"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Perfil / Uso permitido & Facturación
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={tenantProfile}
                    onChange={(e) => setTenantProfile(e.target.value)}
                    placeholder="Ej. Familia / Empresa"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                  />
                  <select
                    value={facturable}
                    onChange={(e) => setFacturable(e.target.value)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                  >
                    <option value="No aplica (Recibo de arrendamiento SUNAT)">Recibo arrendamiento</option>
                    <option value="Sí emite factura (Más IGV)">Emite factura (+ IGV)</option>
                    <option value="Sí emite factura (IGV incluido)">Factura (IGV incluido)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* APARTADO 3: UBICACIÓN Y MAPA INTERACTIVO */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-5 shadow-2xs">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--arena-borde)]">
          <span className="w-7 h-7 rounded-lg bg-[var(--azul)] text-white text-xs font-extrabold flex items-center justify-center">
            3
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
              Ubicación, Nivel y Mapa Interactivo
            </h3>
            <p className="text-[11px] text-[var(--texto-secundario)]">
              Al elegir el distrito se auto-ubican las coordenadas del mapa o puedes pegar un enlace de Google Maps.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Distrito o Ciudad *
            </label>
            <input
              type="text"
              required
              list="lima-peru-districts"
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              placeholder="Ej. Miraflores, San Isidro, Cusco..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
            <datalist id="lima-peru-districts">
              {DISTRICT_COORDS_PRESETS.map((d) => (
                <option key={d.name} value={d.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Ubicación pública (visible en tarjeta) *
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Cerca al Parque Kennedy, Miraflores, Lima"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Referencia / Dirección exacta (opcional)
            </label>
            <input
              type="text"
              value={referenceAddress}
              onChange={(e) => setReferenceAddress(e.target.value)}
              placeholder="Ej. Altura cdra. 4 Av. Benavides"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                Nivel / Piso ubicado
              </label>
              <input
                type="text"
                value={floorLevel}
                onChange={(e) => setFloorLevel(e.target.value)}
                placeholder="Ej. Piso 8 / Puerta calle"
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">
                Orientación / Vista
              </label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              >
                <option value="Vista exterior">Vista exterior</option>
                <option value="Vista interior">Vista interior</option>
                <option value="Frente a parque">Frente a parque</option>
                <option value="Frente al mar">Frente al mar</option>
                <option value="En esquina">En esquina</option>
                <option value="Doble frente">Doble frente</option>
              </select>
            </div>
          </div>
        </div>

        {/* Google Maps Extractor + Lat/Lng */}
        <div className="p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 relative">
              <MapPin className="w-4 h-4 text-[var(--oro)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mapsPasteInput}
                onChange={(e) => setMapsPasteInput(e.target.value)}
                placeholder="Pega enlace de Google Maps o coordenadas (-12.121, -77.029)"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-xs sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleParseMapsUrl}
              className="px-4 py-2 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer"
            >
              Extraer coordenadas
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">Latitud</label>
              <input
                type="text"
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--arena-borde)] bg-white font-mono text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">Longitud</label>
              <input
                type="text"
                value={lngStr}
                onChange={(e) => setLngStr(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[var(--arena-borde)] bg-white font-mono text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* APARTADO 4: DIMENSIONES, DISTRIBUCIÓN Y FICHA TÉCNICA */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-5 shadow-2xs">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--arena-borde)]">
          <span className="w-7 h-7 rounded-lg bg-[var(--azul)] text-white text-xs font-extrabold flex items-center justify-center">
            4
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
              Medidas, Distribución y Ficha Técnica
            </h3>
            <p className="text-[11px] text-[var(--texto-secundario)]">
              Campos adaptados para {propertyType}. Deja en blanco o en 0 lo que no aplique.
            </p>
          </div>
        </div>

        {/* Areas & Dimensions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              <Ruler className="w-3.5 h-3.5 inline mr-1 text-[var(--oro)]" />
              Área total (m²) *
            </label>
            <input
              type="number"
              min={1}
              step="0.01"
              required
              value={areaM2Str}
              onChange={(e) => setAreaM2Str(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Área techada (m²)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={builtAreaM2Str}
              onChange={(e) => setBuiltAreaM2Str(e.target.value)}
              placeholder="Opcional"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Área de terreno (m²)
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={landAreaM2Str}
              onChange={(e) => setLandAreaM2Str(e.target.value)}
              placeholder="Casas / Terrenos"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">
              Zonificación / Parámetros
            </label>
            <input
              type="text"
              value={zoning}
              onChange={(e) => setZoning(e.target.value)}
              placeholder="Ej. RDM, RDA, CZ, I2"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>
        </div>

        {/* Frontage & Depth (especially useful for Terreno, Casa, Local, Edificio, Almacen) */}
        {(propertyType === 'Terreno' ||
          propertyType === 'Casa' ||
          propertyType === 'Local comercial' ||
          propertyType === 'Edificio' ||
          propertyType === 'Almacén / Depósito') && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)]">
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Frente (metros)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={frontageMStr}
                onChange={(e) => setFrontageMStr(e.target.value)}
                placeholder="Ej. 12"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Fondo (metros)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={depthMStr}
                onChange={(e) => setDepthMStr(e.target.value)}
                placeholder="Ej. 25"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Pisos totales</label>
              <input
                type="number"
                min={1}
                value={totalFloorsStr}
                onChange={(e) => setTotalFloorsStr(e.target.value)}
                placeholder="Ej. 2"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              />
            </div>
          </div>
        )}

        {/* Distribution Counts */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {showBedroomsField && (
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">{bedroomsLabel}</label>
              <input
                type="number"
                min={0}
                value={bedroomsStr}
                onChange={(e) => setBedroomsStr(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Baños completos</label>
            <input
              type="number"
              min={0}
              value={bathroomsStr}
              onChange={(e) => setBathroomsStr(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Medios baños</label>
            <input
              type="number"
              min={0}
              value={halfBathroomsStr}
              onChange={(e) => setHalfBathroomsStr(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Cocheras / Estac.</label>
            <input
              type="number"
              min={0}
              value={parkingSpacesStr}
              onChange={(e) => setParkingSpacesStr(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Depósitos</label>
            <input
              type="number"
              min={0}
              value={storageUnitsStr}
              onChange={(e) => setStorageUnitsStr(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
          </div>
        </div>

        {/* Condition, Antiquity, Parking Type, Furnished, Pets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Antigüedad</label>
            <select
              value={antiquity}
              onChange={(e) => setAntiquity(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
            >
              {antiquity === '' && <option value="">Sin especificar</option>}
              {ANTIQUITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--azul)] mb-1">Estado</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
            >
              {condition === '' && <option value="">Sin especificar</option>}
              {CONDITION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {propertyType !== 'Terreno' && (
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Amoblado / Equip.</label>
              <select
                value={furnished}
                onChange={(e) => setFurnished(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              >
                {furnished === '' && <option value="">Sin especificar</option>}
                <option value="Sin amoblar">Sin amoblar</option>
                <option value="Semiamoblado / Línea blanca">Semiamoblado / Línea blanca</option>
                <option value="Totalmente amoblado">Totalmente amoblado</option>
                <option value="Implementado (Oficina/Local)">Implementado (Oficina / Local)</option>
              </select>
            </div>
          )}

          {(propertyType === 'Departamento' || propertyType === 'Casa') && (
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Mascotas</label>
              <select
                value={petsAllowed}
                onChange={(e) => setPetsAllowed(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              >
                {petsAllowed === '' && <option value="">Sin especificar</option>}
                <option value="Sí">Sí (Pet friendly)</option>
                <option value="No">No permitidas</option>
                <option value="A consultar">A consultar</option>
              </select>
            </div>
          )}

          {(parseInt(parkingSpacesStr, 10) || 0) > 0 && (
            <div>
              <label className="block text-xs font-bold text-[var(--azul)] mb-1">Tipo de cochera</label>
              <select
                value={parkingType}
                onChange={(e) => setParkingType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-sm"
              >
                {parkingType && !PARKING_TYPE_OPTIONS.includes(parkingType) && (
                  <option value={parkingType}>{parkingType}</option>
                )}
                {PARKING_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'En condominio / Visitas' ? 'En condominio' : opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* APARTADO 5: DESCRIPCIÓN, EQUIPAMIENTO Y ENTORNO */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-5 shadow-2xs">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--arena-borde)]">
          <span className="w-7 h-7 rounded-lg bg-[var(--azul)] text-white text-xs font-extrabold flex items-center justify-center">
            5
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
              Descripción, Equipamiento y Entorno Cercano
            </h3>
            <p className="text-[11px] text-[var(--texto-secundario)]">
              Describe el inmueble y selecciona sus principales atributos y lugares cercanos.
            </p>
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label className="text-xs font-bold text-[var(--azul)]">
              Descripción completa de la propiedad *
            </label>
            <button
              type="button"
              onClick={handleAutoDescription}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--terracota)] hover:text-[var(--terracota-hover)] hover:underline cursor-pointer"
            >
              <Wand2 className="w-3 h-3" />
              <span>Generar borrador</span>
            </button>
          </div>
          <textarea
            rows={4}
            required
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe distribución, acabados, iluminación, beneficios del edificio/zona y ventajas de inversión..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm leading-relaxed focus:outline-hidden focus:ring-2 focus:ring-[var(--azul)]"
          />
        </div>

        {/* Suggested Amenities Checklist */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-[var(--azul)]">
            Características y equipamiento destacado ({features.length} seleccionadas)
          </label>
          <div className="flex flex-wrap gap-2">
            {selectedTypeConfig.suggestedFeatures.map((feat) => {
              const selected = features.includes(feat);
              return (
                <button
                  key={feat}
                  type="button"
                  onClick={() => handleToggleSuggestedFeature(feat)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[var(--azul)] text-white border-[var(--azul)] shadow-2xs'
                      : 'bg-[var(--arena-clara)] text-[var(--azul)] border-[var(--arena-borde)] hover:bg-white'
                  }`}
                >
                  {selected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                  <span>{feat}</span>
                </button>
              );
            })}
          </div>

          {/* Custom Feature Add */}
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={customFeatureInput}
              onChange={(e) => setCustomFeatureInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomFeature();
                }
              }}
              placeholder="Agregar otra característica (ej. Terraza con piscina temperada)..."
              className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--arena-borde)] text-base sm:text-sm"
            />
            <button
              type="button"
              onClick={handleAddCustomFeature}
              className="px-4 py-2 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar</span>
            </button>
          </div>

          {/* Active custom features not in suggested list */}
          {features.some((f) => !selectedTypeConfig.suggestedFeatures.includes(f)) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {features
                .filter((f) => !selectedTypeConfig.suggestedFeatures.includes(f))
                .map((feat) => (
                  <span
                    key={feat}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--azul-claro)] border border-[var(--arena-borde)] text-xs font-bold text-[var(--azul)]"
                  >
                    <span>{feat}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleSuggestedFeature(feat)}
                      className="text-slate-500 hover:text-[var(--terracota)] cursor-pointer"
                      aria-label={`Quitar ${feat}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
            </div>
          )}
        </div>

        {/* Nearby Amenities by Category */}
        <div className="pt-2 border-t border-[var(--arena-borde)] space-y-3">
          <div className="text-xs font-bold text-[var(--azul)] flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-[var(--oro)]" />
            <span>Equipamiento cercano (separado por comas)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">
                Parques y Recreación
              </label>
              <input
                type="text"
                value={parksNearby}
                onChange={(e) => setParksNearby(e.target.value)}
                placeholder="Ej. Parque El Olivar, Malecón Cisneros"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">
                Comercio y Gastronomía
              </label>
              <input
                type="text"
                value={commerceNearby}
                onChange={(e) => setCommerceNearby(e.target.value)}
                placeholder="Ej. Supermercado Wong, Cafeterías, Bancos"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">
                Conectividad y Vías
              </label>
              <input
                type="text"
                value={transportNearby}
                onChange={(e) => setTransportNearby(e.target.value)}
                placeholder="Ej. Av. Javier Prado, Estación Metropolitano"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[var(--texto-secundario)] block mb-1">
                Colegios y Salud
              </label>
              <input
                type="text"
                value={educationHealthNearby}
                onChange={(e) => setEducationHealthNearby(e.target.value)}
                placeholder="Ej. Clínica Anglo Americana, Colegio Markham"
                className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* APARTADO 6: GALERÍA DE FOTOS Y VIDEO */}
      <section className="p-4 sm:p-6 rounded-2xl bg-white border border-[var(--arena-borde)] space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--arena-borde)]">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[var(--azul)] text-white text-xs font-extrabold flex items-center justify-center">
              6
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--azul)]">
                Fotos, Portada y Video / Tour 360°
              </h3>
              <p className="text-[11px] text-[var(--texto-secundario)]">
                Sube hasta {MAX_GALLERY_PHOTOS} fotos desde tu celular/PC (se optimizan automáticamente) o pega enlaces URL.
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              estimatedPayloadKB > 800
                ? 'bg-[var(--terracota-suave)] border-[var(--terracota)]/25 text-[var(--terracota)]'
                : 'bg-[var(--arena-clara)] border-[var(--arena-borde)] text-[var(--texto-secundario)]'
            }`}
          >
            {gallery.length}/{MAX_GALLERY_PHOTOS} fotos · {estimatedPayloadKB} / 900 KB
          </span>
        </div>

        {/* Upload Dropzone & URL Adder */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadPhotos}
              className="hidden"
              id="admin-property-photos-input"
            />
            <label
              htmlFor="admin-property-photos-input"
              className="h-full min-h-[56px] px-4 py-3 rounded-2xl border-2 border-dashed border-[var(--azul)]/40 bg-[var(--azul-claro)]/50 hover:bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center gap-2.5 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              {compressingImages ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Optimizando fotos...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Subir fotos desde PC / Celular</span>
                </>
              )}
            </label>
          </div>

          <div className="flex gap-2 items-center">
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              placeholder="O pegar URL de foto (https://...)"
              className="flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              Agregar URL
            </button>
          </div>
        </div>

        {/* Gallery Preview Grid */}
        {gallery.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {gallery.map((imgSrc, idx) => (
              <div
                key={`${idx}-${imgSrc.slice(0, 24)}`}
                className={`relative rounded-xl overflow-hidden border-2 bg-[var(--arena-suave)] aspect-[4/3] group ${
                  idx === 0 ? 'border-[var(--azul)] ring-2 ring-[var(--azul)]/20' : 'border-[var(--arena-borde)]'
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`Foto ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-[var(--azul)] text-white text-[10px] font-extrabold shadow-xs">
                    PORTADA
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 p-1.5 bg-slate-950/70 backdrop-blur-xs flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveGalleryImage(idx, -1)}
                      className="p-1 rounded bg-white/20 hover:bg-white/35 text-white disabled:opacity-30 cursor-pointer"
                      title="Mover a la izquierda"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === gallery.length - 1}
                      onClick={() => handleMoveGalleryImage(idx, 1)}
                      className="p-1 rounded bg-white/20 hover:bg-white/35 text-white disabled:opacity-30 cursor-pointer"
                      title="Mover a la derecha"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {idx !== 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetAsCover(idx)}
                        className="px-1.5 py-0.5 rounded bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white text-[10px] font-bold cursor-pointer"
                      >
                        Portada
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="p-1 rounded bg-[var(--terracota)] hover:bg-[var(--terracota-hover)] text-white cursor-pointer"
                      title="Eliminar foto"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-center text-xs text-[var(--texto-secundario)] flex flex-col items-center gap-2">
            <Camera className="w-6 h-6 text-[var(--oro)]" />
            <span>Aún no agregaste fotos. Sube al menos 1 foto o usa una de muestra rápida:</span>
            <button
              type="button"
              onClick={() => {
                const sample = siteData.properties[0]?.image;
                if (sample) setGallery([sample]);
              }}
              className="px-3 py-1.5 rounded-lg bg-white border border-[var(--arena-borde)] hover:border-[var(--azul)] text-xs font-bold text-[var(--azul)] cursor-pointer"
            >
              Usar imagen de referencia temporal
            </button>
          </div>
        )}

        {/* Video / Virtual Tour */}
        <div>
          <label className="block text-xs font-bold text-[var(--azul)] mb-1 flex items-center gap-1.5">
            <Video className="w-4 h-4 text-[var(--oro)]" />
            <span>Enlace a Video / Reel / Tour Virtual 360° (opcional)</span>
          </label>
          <input
            type="url"
            value={videoOrTourUrl}
            onChange={(e) => setVideoOrTourUrl(e.target.value)}
            placeholder="https://youtube.com/... o https://www.instagram.com/reel/..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] text-xs sm:text-sm"
          />
        </div>
      </section>

      {/* APARTADO 7: NOTIFICACIÓN Y PUBLICACIÓN */}
      <section className="p-4 sm:p-5 rounded-2xl bg-[var(--morado)] text-white space-y-4 shadow-lg">
        {!initialProperty && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white/10 border border-white/15 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={notifySubscribers}
              onChange={(e) => setNotifySubscribers(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[var(--oro)]"
            />
            <div>
              <div className="font-bold flex items-center gap-1.5 text-white">
                <Bell className="w-3.5 h-3.5 text-[var(--oro)]" />
                <span>Avisar automáticamente dentro del sitio a usuarios registrados</span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5">
                Enviará una notificación a quienes tengan activadas las alertas de nuevas propiedades.
              </p>
            </div>
          </label>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="text-white/75">Resumen de publicación</div>
            <div className="font-extrabold text-sm text-white">
              {operation} · {propertySubtype || propertyType} · {district || 'Lima'} ·{' '}
              <span className="text-[var(--arena)]">{resolvedPriceString || 'Precio por definir'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-3 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 sm:flex-initial px-6 py-3 min-h-[44px] rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white border border-white/25 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>
                    {submitLabel ||
                      (initialProperty ? 'Guardar cambios de propiedad' : 'Publicar propiedad ahora')}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
};
