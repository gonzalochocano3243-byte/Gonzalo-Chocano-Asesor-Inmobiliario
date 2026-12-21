import heroLimaImg from '../assets/media/hero_lima_skyline_1794340068656.jpg';
import propDepaImg from '../assets/media/prop_depa_miraflores_1794340067901.jpg';
import propCasaImg from '../assets/media/prop_casa_surco_1794340069037.jpg';
import propTerrenoImg from '../assets/media/prop_terreno_valle_1794340087967.jpg';
import propLocalImg from '../assets/media/prop_local_comercial_1794340088437.jpg';
import propOficinaImg from '../assets/media/prop_oficina_san_isidro_1794340069663.jpg';
import realMaleconFaroImg from '../assets/media/real_malecon_faro_miraflores.jpg';
import realPuenteVillenaImg from '../assets/media/real_miraflores_puente_villena.jpg';
import realDepaInteriorBalconImg from '../assets/media/real_depa_interior_balcon.jpg';
import realCasaPalmerasImg from '../assets/media/real_casa_palmeras_cochera.jpg';
import realDepaSalaLuminosaImg from '../assets/media/real_depa_sala_luminosa.jpg';
import realValleVerdeTerrenoImg from '../assets/media/real_valle_verde_terreno.jpg';
import realLocalCafeImg from '../assets/media/real_local_cafe_miraflores.jpg';
import realOficinaInteriorImg from '../assets/media/real_oficina_interior_vidrio.jpg';
import realSanIsidroTorresImg from '../assets/media/real_san_isidro_torres_financiero.jpg';
import realSanBorjaParqueImg from '../assets/media/real_san_borja_parque_depas.jpg';
import realContratoFirmaImg from '../assets/media/real_contrato_firma_venta.jpg';

const ASSET_FILENAME_MAP: Record<string, string> = {
  'hero_lima_skyline_1794340068656.jpg': heroLimaImg,
  'prop_depa_miraflores_1794340067901.jpg': propDepaImg,
  'prop_casa_surco_1794340069037.jpg': propCasaImg,
  'prop_terreno_valle_1794340087967.jpg': propTerrenoImg,
  'prop_local_comercial_1794340088437.jpg': propLocalImg,
  'prop_oficina_san_isidro_1794340069663.jpg': propOficinaImg,
  'real_malecon_faro_miraflores.jpg': realMaleconFaroImg,
  'real_miraflores_puente_villena.jpg': realPuenteVillenaImg,
  'real_depa_interior_balcon.jpg': realDepaInteriorBalconImg,
  'real_casa_palmeras_cochera.jpg': realCasaPalmerasImg,
  'real_depa_sala_luminosa.jpg': realDepaSalaLuminosaImg,
  'real_valle_verde_terreno.jpg': realValleVerdeTerrenoImg,
  'real_local_cafe_miraflores.jpg': realLocalCafeImg,
  'real_oficina_interior_vidrio.jpg': realOficinaInteriorImg,
  'real_san_isidro_torres_financiero.jpg': realSanIsidroTorresImg,
  'real_san_borja_parque_depas.jpg': realSanBorjaParqueImg,
  'real_contrato_firma_venta.jpg': realContratoFirmaImg,
};

const ASSET_STEM_FALLBACKS: Array<[string, string]> = [
  ['hero_lima_skyline_1794340068656', heroLimaImg],
  ['prop_depa_miraflores_1794340067901', propDepaImg],
  ['prop_casa_surco_1794340069037', propCasaImg],
  ['prop_terreno_valle_1794340087967', propTerrenoImg],
  ['prop_local_comercial_1794340088437', propLocalImg],
  ['prop_oficina_san_isidro_1794340069663', propOficinaImg],
  ['real_malecon_faro_miraflores', realMaleconFaroImg],
  ['real_miraflores_puente_villena', realPuenteVillenaImg],
  ['real_depa_interior_balcon', realDepaInteriorBalconImg],
  ['real_casa_palmeras_cochera', realCasaPalmerasImg],
  ['real_depa_sala_luminosa', realDepaSalaLuminosaImg],
  ['real_valle_verde_terreno', realValleVerdeTerrenoImg],
  ['real_local_cafe_miraflores', realLocalCafeImg],
  ['real_oficina_interior_vidrio', realOficinaInteriorImg],
  ['real_san_isidro_torres_financiero', realSanIsidroTorresImg],
  ['real_san_borja_parque_depas', realSanBorjaParqueImg],
  ['real_contrato_firma_venta', realContratoFirmaImg],
];

export function resolveSiteAssetUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const cleanPath = url.split('?')[0];
  const fileName = cleanPath.split('/').pop() || '';
  if (fileName && ASSET_FILENAME_MAP[fileName]) {
    return ASSET_FILENAME_MAP[fileName];
  }
  if (fileName) {
    const stemMatch = ASSET_STEM_FALLBACKS.find(([stem]) => fileName.startsWith(stem));
    if (stemMatch) {
      return stemMatch[1];
    }
  }
  return url;
}

export interface NearbyAmenity {
  category: string;
  items: string[];
}

export interface PropertySaleDetails {
  financingEligible?: boolean;
  alcabalExempt?: boolean;
  arbitriosApprox?: string;
  predialApprox?: string;
  deliveryStatus?: string;
}

export interface PropertyRentalDetails {
  guaranteeTerms?: string;
  minLeaseMonths?: number;
  maintenanceIncludes?: string;
  utilitiesIncluded?: string;
  availabilityDate?: string;
  tenantProfile?: string;
  facturable?: string;
}

export interface Property {
  id: string;
  title: string;
  operation: 'Venta' | 'Alquiler';
  propertyType:
    | 'Departamento'
    | 'Casa'
    | 'Terreno'
    | 'Local comercial'
    | 'Oficina'
    | 'Edificio'
    | 'Almacén / Depósito'
    | 'Proyecto'
    | string;
  propertySubtype?: string;
  price: string;
  currency?: 'USD' | 'PEN';
  numericPrice?: number;
  negotiable?: boolean;
  location: string;
  referenceAddress?: string;
  district: string;
  bedrooms?: number;
  bathrooms?: number;
  halfBathrooms?: number;
  areaM2: number;
  builtAreaM2?: number;
  landAreaM2?: number;
  terraceAreaM2?: number;
  frontageM?: number;
  depthM?: number;
  parkingSpaces?: number;
  parkingType?: string;
  storageUnits?: number;
  totalFloors?: number;
  antiquity?: string;
  condition?: string;
  orientation?: string;
  furnished?: string;
  petsAllowed?: string;
  zoning?: string;
  legalStatus?: string;
  videoOrTourUrl?: string;
  saleDetails?: PropertySaleDetails;
  rentalDetails?: PropertyRentalDetails;
  publishedAt?: string;
  updatedAt?: string;
  image: string;
  gallery: string[];
  featured?: boolean;
  status?: 'disponible' | 'reservada' | 'vendida';
  tags?: string[];
  showPricePerM2?: boolean;
  pricePerM2Basis?: 'total' | 'built';
  approximateLocation?: boolean;
  mapsUrl?: string;
  whatsappMessage?: string;
  adjacentPropertyId?: string;
  legalNotice?: string;
  description: string;
  distribution?: string[];
  distributionMode?: 'list' | 'levels';
  condoFeatures?: string[];
  coords: {
    lat: number;
    lng: number;
  };
  features: string[];
  nearbyAmenities: NearbyAmenity[];
  maintenanceEstimated?: string;
  floorLevel?: string;
}

export function formatPricePerM2(
  property: Pick<
    Property,
    'price' | 'currency' | 'numericPrice' | 'areaM2' | 'builtAreaM2' | 'pricePerM2Basis' | 'operation'
  >
): string | null {
  if (property.operation !== 'Venta') return null;
  const useBuilt =
    property.pricePerM2Basis === 'built' &&
    typeof property.builtAreaM2 === 'number' &&
    property.builtAreaM2 > 0;
  const divisorArea = useBuilt ? property.builtAreaM2! : property.areaM2;
  if (!divisorArea || divisorArea <= 0) return null;
  const digits = (property.price || '').replace(/[^0-9]/g, '');
  const parsedFromText = digits ? parseInt(digits, 10) : 0;
  const amount =
    parsedFromText > 0
      ? parsedFromText
      : typeof property.numericPrice === 'number' && property.numericPrice > 0
      ? property.numericPrice
      : 0;
  if (!amount) return null;
  const isPen =
    property.price.includes('S/') ||
    property.price.toUpperCase().includes('PEN') ||
    property.currency === 'PEN';
  const prefix = isPen ? 'S/' : 'US$';
  const perM2 = Math.round(amount / divisorArea);
  return useBuilt
    ? `≈ ${prefix} ${perM2.toLocaleString('en-US')} por m² construido`
    : `≈ ${prefix} ${perM2.toLocaleString('en-US')} por m²`;
}

export interface Service {
  id: string;
  title: string;
  iconName: 'key' | 'tag' | 'building' | 'calculator' | 'file-check' | 'banknote';
  description: string;
  isActionable?: boolean;
  actionText?: string;
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  readTime: string;
  category: string;
  image: string;
  content: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const siteData = {
  agent: {
    name: 'Gonzalo Chocano',
    title: 'Asesor Inmobiliario',
    brandSubtitle: 'Asesor Inmobiliario Independiente',
    location: 'Lima y todo el Perú',
    phone: '950738980',
    phoneFormatted: '+51 950 738 980',
    whatsappNumber: '51950738980',
    email: 'gonzalochocano3243@gmail.com',
    instagram: '@gonzalo.chocano',
    instagramUrl: 'https://www.instagram.com/gonzalo.chocano',
    photo: '/assets/aistudio/WhatsApp_Image_2026-12-07_at_11.45.18_PM_e0c63a37.jpeg',
  },

  hero: {
    title: 'Encuentra el lugar donde quieres vivir o invertir',
    subtitle: 'Asesoría inmobiliaria personalizada en Lima y todo el Perú, con atención cercana de principio a fin.',
    backgroundImage: heroLimaImg,
  },

  properties: [
    {
      id: 'prop-la-molina-1',
      title: 'Departamento en primer piso con 2 patios y cochera grande, La Molina',
      operation: 'Venta',
      propertyType: 'Departamento',
      propertySubtype: 'Primer piso',
      price: 'US$ 130,000',
      currency: 'USD',
      numericPrice: 130000,
      showPricePerM2: true,
      status: 'disponible',
      location: 'La Molina, Lima (ubicación referencial)',
      district: 'La Molina',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=La+Molina,+Lima,+Perú',
      whatsappMessage:
        'Hola Gonzalo, me interesa el departamento en venta en La Molina ({{price}}, 100 m², 3 dormitorios). ¿Podemos coordinar una visita?',
      bedrooms: 3,
      bathrooms: 3,
      areaM2: 100,
      parkingSpaces: 1,
      parkingType: 'Amplia, entra una camioneta',
      floorLevel: 'Primer piso',
      featured: true,
      tags: ['Destacada', 'Primer piso', 'Condominio con seguridad 24/7'],
      publishedAt: '2026-12-17T16:49:00.000Z',
      image: '/assets/aistudio/932734249_29156202260716366_4028269973051402396_n_15bf32df.jpg',
      gallery: [
        '/assets/aistudio/932734249_29156202260716366_4028269973051402396_n_15bf32df.jpg',
        '/assets/aistudio/930384175_29156203777382881_2221485532599593540_n_3caaaf32.jpg',
        '/assets/aistudio/931557534_29156271557376103_5984317639721364788_n_926451cb.jpg',
        '/assets/aistudio/929191044_29156202580716334_3773496958944986713_n_5bacc577.jpg',
        '/assets/aistudio/933346814_29156203254049600_8287467985996447244_n_fa921bbd.jpg',
        '/assets/aistudio/935079561_29156203017382957_2303956917511420086_n_aa7d95d0.jpg',
        '/assets/aistudio/935413113_29156201800716412_4738377484361836732_n_d464ff2a.jpg',
        '/assets/aistudio/929316887_29156202827382976_7422951309361381915_n_7b498f68.jpg',
        '/assets/aistudio/932292073_29156204120716180_8353566892539217958_n_251e2383.jpg',
        '/assets/aistudio/933915512_29156219440714648_483332645401226010_n_86ab9f97.jpg',
      ],
      description:
        'Departamento de 100 m² en primer piso, dentro de un condominio privado rodeado de parques internos y con seguridad las 24 horas. Sala y comedor amplios, con mampara de vidrio templado que se abre a un balcón muy iluminado con vista al parque. Cocina con repostería alta y baja, y lavandería con tendales. Cuenta con dos patios, cuarto y baño de servicio y una cochera grande donde entra una camioneta.',
      distribution: [
        'Dormitorio principal: baño completo incorporado, amplio espacio para closet, vista al jardín, entra cama queen.',
        'Segundo dormitorio: closet y salida al segundo patio, entra cama queen.',
        'Tercer dormitorio: pequeño, ideal como escritorio o estudio, con salida al segundo patio.',
      ],
      condoFeatures: [
        'Condominio privado (departamento en primer piso)',
        'Rodeado de parques internos y áreas verdes',
        'Seguridad las 24 horas (24/7)',
      ],
      coords: { lat: -12.0846, lng: -76.9389 },
      features: [
        'Departamento en primer piso dentro de condominio privado',
        'Sala y comedor amplios con mampara de vidrio templado',
        'Balcón muy iluminado con vista al parque',
        'Cocina con repostería alta y baja',
        'Lavandería con tendales',
        'Dos patios',
        'Cuarto y baño de servicio',
        '1 cochera grande (amplia, entra una camioneta)',
      ],
      nearbyAmenities: [
        {
          category: 'Zona y Entorno Referencial',
          items: [
            'La Molina, Lima (ubicación referencial, sin dirección exacta)',
            'Condominio privado rodeado de parques internos',
            'Seguridad y control las 24 horas',
          ],
        },
      ],
    },
    {
      id: 'prop-san-borja-1',
      title: 'Casa de 2 pisos con sótano, azotea y cochera para 3 autos, San Borja',
      operation: 'Venta',
      propertyType: 'Casa',
      price: 'US$ 450,000',
      currency: 'USD',
      numericPrice: 450000,
      negotiable: true,
      showPricePerM2: true,
      pricePerM2Basis: 'built',
      status: 'disponible',
      location: 'San Borja, Lima (ubicación referencial)',
      district: 'San Borja',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=San+Borja,+Lima,+Perú',
      whatsappMessage:
        'Hola Gonzalo, me interesa la casa en venta en San Borja ({{price}}, 250 m² construidos, 6 dormitorios). ¿Podemos coordinar una visita?',
      bedrooms: 6,
      bathrooms: 4,
      halfBathrooms: 1,
      areaM2: 200,
      landAreaM2: 200,
      builtAreaM2: 250,
      parkingSpaces: 3,
      totalFloors: 2,
      floorLevel: 'Sótano, 2 pisos y azotea',
      featured: false,
      tags: ['Precio negociable', 'Cochera para 3 autos', 'Frente a polideportivo'],
      publishedAt: '2026-12-18T15:41:00.000Z',
      image: '/assets/aistudio/937259401_29154115390925053_8782033202526789025_n_61784614.jpg',
      gallery: [
        '/assets/aistudio/937259401_29154115390925053_8782033202526789025_n_61784614.jpg',
        '/assets/aistudio/930528306_29154041434265782_3329814841734263444_n_cc093022.jpg',
        '/assets/aistudio/929895432_29154044150932177_3709023648929729372_n_47e517e7.jpg',
        '/assets/aistudio/928406626_29154040694265856_1087929018535342517_n_ceffc3d9.jpg',
        '/assets/aistudio/932634128_29154043204265605_7366643239440745076_n_a6894817.jpg',
        '/assets/aistudio/932922746_29154043827598876_8520314080211887028_n_6f1ad8f5.jpg',
        '/assets/aistudio/928306796_29154042264265699_3660887606562450573_n_f9493bc9.jpg',
        '/assets/aistudio/931366894_29154041827599076_2716080171128000135_n_50855275.jpg',
        '/assets/aistudio/933501238_29154041090932483_91792728884041587_n_a19741c0.jpg',
        '/assets/aistudio/932010211_29154043564265569_7539707222575245871_n_91a09e9b.jpg',
        '/assets/aistudio/930503256_29154042924265633_1500900738257198245_n_a78561c1.jpg',
      ],
      description:
        'Casa de 250 m² construidos sobre un terreno de 200 m², con excelente distribución en sótano, dos pisos y azotea. Ubicada frente al polideportivo y a pocas cuadras del Instituto de Salud del Niño. Cuenta con cochera para 3 autos.',
      distributionMode: 'levels',
      distribution: [
        'Primer piso: sala y comedor muy amplios y luminosos, estudio, medio baño de visita, cocina con repostería alta y baja, cuarto de despensa y amplia terraza.',
        'Sótano: 2 dormitorios con closet y baño completo.',
        'Segundo piso: dormitorio principal con baño incorporado y walk-in closet, 3 dormitorios con closet y 1 baño completo.',
        'Azotea: área de lavandería con tendales, 2 cuartos de servicio y 1 baño completo.',
      ],
      coords: { lat: -12.0964, lng: -77.0017 },
      features: [
        'Terreno de 200 m² y 250 m² construidos',
        'Distribución en sótano, 2 pisos y azotea',
        'Cochera para 3 autos',
        'Sala y comedor muy amplios y luminosos',
        'Estudio independiente y medio baño de visita',
        'Cocina con repostería alta y baja y cuarto de despensa',
        'Amplia terraza',
        'Dormitorio principal con baño incorporado y walk-in closet',
        'Área de lavandería con tendales, 2 cuartos de servicio y baño completo en azotea',
        'Ubicada frente a polideportivo',
      ],
      nearbyAmenities: [
        {
          category: 'Parques y Recreación',
          items: ['Frente al polideportivo'],
        },
        {
          category: 'Colegios y Salud',
          items: ['A pocas cuadras del Instituto de Salud del Niño'],
        },
      ],
    },
    {
      id: 'prop-miraflores-ph-1',
      title: 'Penthouse dúplex con terraza y parrilla en el corazón de Miraflores',
      operation: 'Venta',
      propertyType: 'Departamento',
      propertySubtype: 'Penthouse dúplex',
      price: 'US$ 290,000',
      currency: 'USD',
      numericPrice: 290000,
      showPricePerM2: true,
      status: 'disponible',
      location: 'Miraflores, Lima · Zona Armendáriz (referencial)',
      district: 'Miraflores',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Miraflores,+Lima,+Perú',
      whatsappMessage:
        'Hola Gonzalo, me interesa el penthouse dúplex en venta en Miraflores ({{price}}, 150 m², 2 dormitorios, terraza de 40 m²). ¿Podemos coordinar una visita?',
      bedrooms: 2,
      bathrooms: 5,
      areaM2: 150,
      terraceAreaM2: 40,
      parkingSpaces: 1,
      parkingType: 'Grande',
      storageUnits: 1,
      totalFloors: 2,
      floorLevel: 'Penthouse dúplex (2 niveles)',
      featured: true,
      tags: ['Penthouse', 'Terraza con parrilla', 'Ascensor directo'],
      publishedAt: '2026-12-18T16:14:00.000Z',
      image: '/assets/aistudio/930384134_29156255480711044_6964492696843470350_n_8a1b9a27.jpg',
      gallery: [
        '/assets/aistudio/930384134_29156255480711044_6964492696843470350_n_8a1b9a27.jpg',
        '/assets/aistudio/928233749_29156254597377799_3767763726106794086_n_7263076e.jpg',
        '/assets/aistudio/Dise_o_sin_t_tulo_31888e26.png',
        '/assets/aistudio/934180132_29156254384044487_1494874468909746288_n_6752bb74.jpg',
        '/assets/aistudio/Dise_o_sin_t_tulo_1_f8692cd8.png',
        '/assets/aistudio/932494790_29156254177377841_4578273245030620067_n_f98ab836.jpg',
        '/assets/aistudio/929975929_29156254864044439_6532378123465979481_n_1ddf131c.jpg',
        '/assets/aistudio/933183284_29156253637377895_4692314753029100116_n_03763af7.jpg',
      ],
      description:
        'Penthouse dúplex de 150 m² en el corazón de Miraflores, en la zona de Armendáriz, súper céntrico y cerca de todo. Cuenta con ascensor directo al departamento, una terraza muy amplia de 40 m² con zona de parrilla, cochera grande y depósito.',
      distributionMode: 'levels',
      distribution: [
        'Primer nivel: sala y comedor amplios y muy luminosos, cocina con repostería alta y baja, medio baño de visita y dormitorio secundario con baño incorporado y walk-in closet.',
        'Segundo nivel: dormitorio principal con closet de 2 cuerpos y baño incorporado, salida a la terraza de 40 m² con zona de parrilla, lavandería, y cuarto y baño de servicio.',
        'Terraza: terraza muy amplia de 40 m² con zona de parrilla, con salida directa desde el segundo nivel.',
      ],
      coords: { lat: -12.1191, lng: -77.0300 },
      features: [
        'Penthouse dúplex de 150 m²',
        'Terraza muy amplia de 40 m² con zona de parrilla',
        'Ascensor directo al departamento',
        'Sala y comedor amplios y muy luminosos',
        'Cocina con repostería alta y baja',
        'Dormitorio principal con closet de 2 cuerpos y baño incorporado',
        'Dormitorio secundario con baño incorporado y walk-in closet',
        'Medio baño de visita',
        'Lavandería, cuarto y baño de servicio',
        '1 cochera grande y 1 depósito',
      ],
      nearbyAmenities: [
        {
          category: 'Comercio y Gastronomía',
          items: [
            'Zona Armendáriz, corazón de Miraflores (ubicación referencial, sin dirección exacta)',
            'Súper céntrico y cerca de todo',
          ],
        },
      ],
    },
    {
      id: 'prop-miraflores-depa-1',
      title: 'Departamento remodelado en el corazón de Miraflores, a cuadras del Malecón',
      operation: 'Venta',
      propertyType: 'Departamento',
      condition: 'Remodelado',
      price: 'US$ 194,000',
      currency: 'USD',
      numericPrice: 194000,
      showPricePerM2: true,
      status: 'disponible',
      location: 'Miraflores, Lima (ubicación referencial)',
      district: 'Miraflores',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Miraflores,+Lima,+Perú',
      whatsappMessage:
        'Hola Gonzalo, me interesa el departamento remodelado en venta en Miraflores ({{price}}, 100 m², 3 dormitorios). ¿Podemos coordinar una visita?',
      bedrooms: 3,
      bathrooms: 2,
      halfBathrooms: 1,
      areaM2: 100,
      parkingSpaces: 1,
      parkingType: 'Sótano con control remoto',
      featured: false,
      tags: ['Remodelado', 'Cerca del Malecón', 'Cochera con control remoto'],
      publishedAt: '2026-12-18T16:22:00.000Z',
      image: '/assets/aistudio/929464175_29154096240926968_4513394224910644883_n_beaddd9a.jpg',
      gallery: [
        '/assets/aistudio/929464175_29154096240926968_4513394224910644883_n_beaddd9a.jpg',
        '/assets/aistudio/931335145_29154098404260085_5773840370967990721_n_2b7719ff.jpg',
        '/assets/aistudio/932769402_29154097860926806_314528081285225633_n_c3c081ec.jpg',
        '/assets/aistudio/931798526_29154096444260281_2833143168249147376_n_f00abe6a.jpg',
        '/assets/aistudio/931316245_29154098830926709_8460039674434802384_n_5a8a883b.jpg',
        '/assets/aistudio/936446906_29154096014260324_802970030701660710_n_fcf5f933.jpg',
        '/assets/aistudio/932863340_29154097524260173_6528945706983142607_n_63b5a53a.jpg',
        '/assets/aistudio/932734119_29154097167593542_6353725533467449458_n_40d55164.jpg',
        '/assets/aistudio/Dise_o_sin_t_tulo_fdf0ccb7.png',
      ],
      description:
        'Departamento de 100 m² totalmente remodelado, en el corazón de Miraflores y a pocas cuadras del Malecón, cerca de todo. Ambientes amplios con mucha iluminación natural, sala y comedor espaciosos, y cocina con repostería alta y baja, campana extractora e instalación para lavadora y secadora. Incluye cuarto y baño de servicio, y una cochera en sótano con control remoto donde entra una camioneta.',
      distribution: [
        'Dormitorio principal: amplio (entra cama king), con baño incorporado y doble closet.',
        'Dos dormitorios secundarios: grandes, con closet, que comparten un baño completo.',
        'Medio baño de visita.',
        'Cuarto y baño de servicio.',
      ],
      coords: { lat: -12.1191, lng: -77.0300 },
      features: [
        'Totalmente remodelado, 100 m²',
        'Ambientes amplios con mucha iluminación natural',
        'Sala y comedor espaciosos',
        'Cocina con repostería alta y baja y campana extractora',
        'Instalación para lavadora y secadora',
        'Dormitorio principal amplio (entra cama king) con baño incorporado y doble closet',
        '2 dormitorios secundarios grandes con closet y baño completo compartido',
        'Medio baño de visita',
        'Cuarto y baño de servicio',
        '1 cochera en sótano con control remoto (entra una camioneta)',
      ],
      nearbyAmenities: [
        {
          category: 'Parques y Recreación',
          items: ['A pocas cuadras del Malecón de Miraflores'],
        },
        {
          category: 'Comercio y Gastronomía',
          items: ['Corazón de Miraflores, cerca de todo (ubicación referencial, sin dirección exacta)'],
        },
      ],
    },
    {
      id: 'prop-chorrillos-ind-1',
      title: 'Terreno de 2,539 m² con zonificación residencial (RDM) y local existente, Chorrillos',
      operation: 'Venta',
      propertyType: 'Almacén / Depósito',
      propertySubtype: 'Local industrial',
      price: 'US$ 2,412,050',
      currency: 'USD',
      numericPrice: 2412050,
      showPricePerM2: true,
      pricePerM2Basis: 'total',
      status: 'disponible',
      location: 'Chorrillos, Lima (ubicación referencial)',
      district: 'Chorrillos',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Chorrillos,+Lima,+Perú',
      adjacentPropertyId: 'prop-chorrillos-lote-22',
      whatsappMessage:
        'Hola Gonzalo, me interesa el local industrial en Chorrillos (terreno de 2,539 m²). ¿Podemos coordinar una visita?',
      areaM2: 2539.61,
      landAreaM2: 2539.61,
      builtAreaM2: 1072,
      totalFloors: 2,
      floorLevel: '2 niveles',
      zoning: 'RDM (Residencial de Densidad Media)',
      legalStatus: 'Predio urbano inscrito en Registros Públicos (SUNARP)',
      featured: false,
      tags: [
        'Industrial',
        'Patio de maniobras',
        'Oficinas',
        'Gran terreno',
        'Colindante con otro terreno',
        'Posible venta conjunta',
      ],
      publishedAt: '2026-12-19T17:09:00.000Z',
      image: '/assets/aistudio/Captura_de_pantalla_2026-12-18_120352_78024e39.png',
      gallery: [
        '/assets/aistudio/Captura_de_pantalla_2026-12-18_120352_78024e39.png',
        '/assets/aistudio/Captura_de_pantalla_2026-12-18_120336_be7a1317.png',
        '/assets/aistudio/Captura_de_pantalla_2026-12-18_120409_01836fd4.png',
        '/assets/aistudio/Captura_de_pantalla_2026-12-18_120215_5507d475.png',
      ],
      description:
        'Amplio inmueble industrial de 2,539.61 m² de terreno en Chorrillos, con aproximadamente 1,070 m² techados distribuidos en dos niveles (1,054 m² en primer piso y 18.55 m² en segundo piso). Cuenta con zona de oficinas con recepción y sala de reuniones, área de producción con laboratorio, almacén y depósito, comedor de empleados, baños y vestidores, patio de maniobras, estacionamientos y garita de control. Incluye área para generador eléctrico, tanque cisterna y tanque elevado, además de jardín interior y jardines exteriores. Ideal para industria ligera, almacén, centro logístico u operación comercial, sujeto a verificación de zonificación y licencias.\n\nEste inmueble colinda con otro terreno con la misma zonificación (RDM), también en Chorrillos. Consulta por la posibilidad de adquirirlos de forma individual o conjunta.',
      legalNotice:
        'Información referencial. Los parámetros urbanísticos provienen de un certificado municipal emitido en 2023 y deben verificarse con un certificado vigente antes de cualquier decisión. Los lotes se ubican dentro del cono de vuelo del Aeródromo Las Palmas, por lo que cualquier proyecto requiere autorización previa de la DGAC. Sujeto a factibilidades de servicios, licencias y verificación de áreas.',
      distributionMode: 'levels',
      distribution: [
        'Primer piso: recepción, hall, oficinas, sala de reuniones, baños, vestidores, almacén, depósito, área de producción con laboratorio, comedor de empleados y kitchenette.',
        'Segundo piso: oficina y acceso a azotea y tanque elevado.',
        'Exteriores: patio de maniobras, estacionamientos, garita de control, jardines, área del generador eléctrico y cisterna.',
      ],
      coords: { lat: -12.1725, lng: -77.0124 },
      features: [
        'Terreno de 2,539.61 m² y aprox. 1,072 m² techados (1,054 m² en 1er piso y 18.55 m² en 2do piso)',
        'Zonificación RDM (Residencial de Densidad Media)',
        'Colinda con otro terreno de 2,586 m² con la misma zonificación (posible venta conjunta)',
        'Predio urbano inscrito en Registros Públicos (SUNARP)',
        'Recepción, hall, oficinas y sala de reuniones',
        'Área de producción con laboratorio, almacén y depósito',
        'Comedor de empleados, kitchenette, baños y vestidores',
        'Patio de maniobras, estacionamientos y garita de control',
        'Área para generador eléctrico, tanque cisterna y tanque elevado',
        'Jardín interior y jardines exteriores',
      ],
      nearbyAmenities: [
        {
          category: 'Zona y Uso Referencial',
          items: [
            'Chorrillos, Lima (ubicación referencial, sin dirección exacta)',
            'Ideal para industria ligera, almacén, centro logístico u operación comercial',
            'Sujeto a verificación de zonificación y licencias',
          ],
        },
      ],
    },
    {
      id: 'prop-chorrillos-lote-22',
      title: 'Terreno colindante con zonificación residencial (RDM), Chorrillos',
      operation: 'Venta',
      propertyType: 'Terreno',
      propertySubtype: 'Terreno urbano',
      price: 'US$ 2,456,700',
      currency: 'USD',
      numericPrice: 2456700,
      showPricePerM2: true,
      pricePerM2Basis: 'total',
      status: 'disponible',
      location: 'Chorrillos, Lima (ubicación referencial)',
      district: 'Chorrillos',
      approximateLocation: true,
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Chorrillos,+Lima,+Perú',
      adjacentPropertyId: 'prop-chorrillos-ind-1',
      whatsappMessage:
        'Hola Gonzalo, me interesa el terreno colindante con zonificación RDM en Chorrillos. ¿Podemos coordinar una visita o recibir más información?',
      areaM2: 2586,
      landAreaM2: 2586,
      zoning: 'RDM (Residencial de Densidad Media)',
      featured: false,
      tags: ['Colindante', 'Zonificación RDM', 'Hasta 8 pisos', 'Posible venta conjunta'],
      publishedAt: '2026-12-19T17:22:00.000Z',
      image: '/assets/aistudio/Captura_414c2ac5.PNG',
      gallery: [
        '/assets/aistudio/Captura_414c2ac5.PNG',
        '/assets/aistudio/m_655_067d41c4.PNG',
        '/assets/aistudio/Captura_8_3cbf2f0b.PNG',
        '/assets/aistudio/Captura_5_3d10824e.PNG',
        '/assets/aistudio/Captura_22_6427bcec.PNG',
        '/assets/aistudio/17_8609ed85.PNG',
      ],
      description:
        'Terreno en Chorrillos con zonificación RDM (Residencial de Densidad Media). Según el certificado de parámetros municipal de 2023, la zonificación contempla conjunto residencial y usos permitidos, con altura de hasta 8 pisos y área libre mínima de 40%. Colinda con otro terreno de 2,539 m² con la misma zonificación, lo que abre la posibilidad de un proyecto de mayor escala si se adquieren en conjunto.\n\nCuenta actualmente con cerco perimetral de ladrillo, doble portón metálico, losa pavimentada, caseta/garita y estructuras existentes.',
      legalNotice:
        'Información referencial. Los parámetros urbanísticos provienen de un certificado municipal emitido en 2023 y deben verificarse con un certificado vigente antes de cualquier decisión. Los lotes se ubican dentro del cono de vuelo del Aeródromo Las Palmas, por lo que cualquier proyecto requiere autorización previa de la DGAC. Sujeto a factibilidades de servicios, licencias y verificación de áreas.',
      coords: { lat: -12.1725, lng: -77.0124 },
      features: [
        'Área de terreno: 2,586 m²',
        'Zonificación RDM (Residencial de Densidad Media)',
        'Parámetros referenciales (certificado municipal 2023): conjunto residencial y usos permitidos',
        'Altura máxima referencial: hasta 8 pisos',
        'Área libre mínima referencial: 40%',
        'Colinda con terreno de 2,539 m² con la misma zonificación (posible venta conjunta)',
        'Cerco perimetral alto de ladrillo, doble portón metálico, losa pavimentada, caseta y estructuras existentes',
      ],
      nearbyAmenities: [
        {
          category: 'Zona y Potencial Referencial',
          items: [
            'Chorrillos, Lima (ubicación referencial, sin dirección exacta)',
            'Posibilidad de adquisición individual o conjunta con el terreno colindante de 2,539 m²',
            'Sujeto a certificado de parámetros vigente, DGAC y factibilidades de servicios',
          ],
        },
      ],
    },
  ] as Property[],

  services: [
    {
      id: 'compra',
      title: 'Compra',
      iconName: 'key',
      description: 'Cuéntame qué propiedad buscas y yo la encuentro por ti. Me indicas tipo, zona, presupuesto y características, y te envío opciones a tu medida.',
      isActionable: true,
      actionText: 'Buscar mi propiedad →',
    },
    {
      id: 'venta',
      title: 'Venta',
      iconName: 'tag',
      description: 'Estrategia de precio, publicación y negociación para vender tu propiedad al mejor valor.',
      isActionable: true,
      actionText: 'Autorizar venta →',
    },
    {
      id: 'alquiler',
      title: 'Alquiler',
      iconName: 'building',
      description: 'Gestión de alquiler de departamentos, casas y locales, para propietarios e inquilinos.',
      isActionable: true,
      actionText: 'Autorizar alquiler →',
    },
    {
      id: 'tasacion',
      title: 'Tasación de tu propiedad',
      iconName: 'calculator',
      description: 'Determino el precio real de tu inmueble con comparables de mercado y análisis de la zona.',
      isActionable: true,
      actionText: 'Ver requisitos y consejos →',
    },
    {
      id: 'legal',
      title: 'Asesoría legal y de documentos',
      iconName: 'file-check',
      description: 'Revisión de documentos, partidas registrales y acompañamiento hasta la firma ante notaría.',
      isActionable: true,
      actionText: 'Ver consejos y casos legales →',
    },
    {
      id: 'financiamiento',
      title: 'Acompañamiento en financiamiento',
      iconName: 'banknote',
      description: 'Orientación en créditos hipotecarios: requisitos, comparación de tasas y precalificación.',
      isActionable: true,
      actionText: 'Ver bancos y consejos →',
    },
  ] as Service[],

  whyChooseMe: [
    {
      title: 'Acompañamiento completo: desde la búsqueda hasta la firma',
      description: 'Te acompaño personalmente en cada paso: búsqueda o valoración, negociación, revisión documental y cierre seguro ante notaría.',
    },
    {
      title: 'Cobertura en Lima y todo el Perú',
      description: 'Atención integral en todos los distritos de Lima Metropolitana y asesoría estratégica para propiedades en provincias.',
    },
    {
      title: 'Atención cercana y personalizada',
      description: 'Trato directo, claro y transparente de principio a fin, cuidando cada detalle para que tomes decisiones con total tranquilidad.',
    },
  ],

  about: {
    headline: 'Asesoría inmobiliaria directa con claridad y compromiso',
    paragraphs: [
      'Soy Gonzalo, asesor inmobiliario. Acompaño a mis clientes a comprar, vender o alquilar con seguridad y claridad.',
      'Trabajo de forma directa y transparente en cada etapa de la operación, evaluando el mercado real y cuidando la documentación legal para que tomes decisiones informadas y sin contratiempos.',
    ],
  },

  articles: [
    {
      id: 'art-1',
      title: 'Qué revisar antes de comprar un departamento',
      summary: 'Aspectos legales, técnicos y comunitarios indispensables para asegurar una inversión sin sorpresas.',
      readTime: '4 min de lectura',
      category: 'Guía de Compra',
      image: realDepaInteriorBalconImg,
      content: [
        'Comprar un departamento es una de las decisiones financieras más importantes. Para que el proceso sea seguro y satisfactorio, existen puntos fundamentales que todo comprador debe verificar:',
        '1. Estudio de títulos y partida electrónica: Solicita una Copia Literal actualizada en SUNARP. Comprueba que el vendedor sea el legítimo titular registral y que el inmueble no presente embargos, hipotecas pendientes ni gravámenes no declarados.',
        '2. Estado de mantenimiento y cuotas comunales: Consulta a la administración del edificio sobre el fondo de reserva y si el propietario actual está al día en sus cuotas de mantenimiento. Una junta organizada garantiza la plusvalía del edificio.',
        '3. Revisión de servicios e instalaciones: Verifica la presión de agua, tablero eléctrico, operatividad de ascensores y estado de áreas comunes.',
        '4. Asesoría especializada: Contar con el acompañamiento de un agente inmobiliario formal te protege ante vicios ocultos y garantiza un cierre notarial seguro.',
      ],
    },
    {
      id: 'art-2',
      title: 'Documentos necesarios para vender tu propiedad',
      summary: 'El expediente clave que debes tener preparado para evitar demoras innecesarias al momento de recibir ofertas.',
      readTime: '3 min de lectura',
      category: 'Guía de Venta',
      image: realContratoFirmaImg,
      content: [
        'Tener la documentación lista antes de salir al mercado acelera notablemente el cierre de la venta y transmite máxima confianza a los potenciales compradores:',
        '1. Copia Literal completa (CRI - Certificado Registral Inmobiliario): Expedido por SUNARP, con una antigüedad no mayor a 30 días, que acredita propiedad y cargas.',
        '2. PU (Predio Urbano) y HR (Hoja Resumen): Emitidos por la municipalidad distrital donde se ubica el predio, que detallan las características y el autovalúo vigente.',
        '3. Constancia de no adeudo municipal: Acredita que el impuesto predial y los arbitrios municipales del año en curso están cancelados en su totalidad.',
        '4. Testimonio de compraventa: La escritura pública anterior inscrita en registros públicos.',
        '5. DNI de los propietarios: Documentos de identidad vigentes de todos los titulares (y cónyuges en caso de sociedad conyugal).',
      ],
    },
    {
      id: 'art-3',
      title: 'Cómo saber cuánto vale tu inmueble realmente',
      summary: 'Por qué el valor sentimental distorsiona los precios y cómo un análisis comparativo de mercado define el éxito.',
      readTime: '4 min de lectura',
      category: 'Mercado Inmobiliario',
      image: realSanIsidroTorresImg,
      content: [
        'Fijar un precio correcto desde el primer día es el factor decisivo entre vender en un tiempo prudencial o desgastar la propiedad en el mercado:',
        '1. El riesgo del sobreprecio: Colocar un precio por encima de la realidad ahuyenta a los compradores más calificados durante las primeras tres semanas, que es cuando el inmueble genera mayor atención.',
        '2. Análisis Comparativo de Mercado (ACM): No se basa en las expectativas de los vecinos, sino en el precio real de metro cuadrado cerrado en notarías y en las propiedades competitivas activas en la misma zona.',
        '3. Factores diferenciales: Antigüedad, estado de conservación, iluminación natural, piso, presencia de cocheras y conectividad vial suman o restan valor real.',
        '4. Tasación profesional: Un estudio de mercado técnico te permite defender tu precio con argumentos objetivos durante la negociación.',
      ],
    },
  ] as Article[],

  faqs: [
    {
      id: 'faq-1',
      question: '¿Qué documentos necesito para iniciar la compra o venta de un inmueble?',
      answer: 'Para vender se requiere la Copia Literal o CRI de Registros Públicos (SUNARP), el autovalúo municipal al día (hojas HR y PU), el recibo del impuesto predial cancelado y el documento de identidad de los propietarios. Para comprar, dependerá de si la operación es al contado o con crédito hipotecario, en cuyo caso necesitarás sustento de ingresos y precalificación bancaria. En ambos casos, te guío paso a paso en la recopilación.',
    },
    {
      id: 'faq-2',
      question: '¿Cuánto tiempo suele tomar el proceso de compraventa o alquiler?',
      answer: 'El tiempo varía según el tipo de inmueble, la zona y el precio fijado. Una propiedad con precio de mercado adecuado y documentación en regla suele encontrar comprador en un plazo promedio de 60 a 90 días, mientras que un alquiler puede concretarse entre 15 y 45 días. Fijar una estrategia de precio correcta desde el inicio es el factor más determinante para no alargar el proceso.',
    },
    {
      id: 'faq-3',
      question: '¿Cómo se determina el precio adecuado de una propiedad?',
      answer: 'Realizo un Análisis Comparativo de Mercado (ACM) riguroso, evaluando ventas recientes de inmuebles similares en la misma zona, propiedades en competencia directa y factores particulares como estado de conservación, piso, orientación, áreas comunes y demanda actual del sector.',
    },
    {
      id: 'faq-4',
      question: '¿Cómo funcionan los honorarios o comisiones del servicio inmobiliario?',
      answer: 'Trabajamos mediante un porcentaje acordado formalmente por escrito sobre el valor final de la transacción, el cual solo se hace efectivo al concretarse la operación exitosa ante notaría o al suscribirse el contrato de alquiler.',
    },
    {
      id: 'faq-5',
      question: '¿Cómo me orientas en el proceso de financiamiento o crédito hipotecario?',
      answer: 'Te asesoro para conocer tu capacidad de endeudamiento y te guío en la comparación de tasas de interés, plazos y requisitos de los principales bancos del país según tu perfil financiero.',
    },
    {
      id: 'faq-6',
      question: '¿Cómo agendamos una visita o una reunión de asesoría?',
      answer: 'Puedes escribirme directamente por WhatsApp al +51 950 738 980 o completar el formulario del sitio. Coordinamos un horario flexible para reunirnos virtualmente o de manera presencial en el inmueble de tu interés.',
    },
  ] as FaqItem[],
};
