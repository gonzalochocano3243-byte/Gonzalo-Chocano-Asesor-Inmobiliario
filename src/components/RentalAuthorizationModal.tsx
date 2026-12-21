import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  Download,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  Trash2,
  ShieldCheck,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Building2,
  Camera,
  Wrench,
  Check,
  IdCard,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface RentalAuthorizationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DocCategory = 'hr_pu' | 'copia_literal' | 'dni_ce' | 'autorizacion' | 'fotos';

interface UploadedDocItem {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl?: string;
}

const MAX_FIRESTORE_DATAURL_CHARS = 800000;

async function fileToSafeDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    if (file.type.startsWith('image/') && file.size > 350 * 1024) {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve(compressed.length <= MAX_FIRESTORE_DATAURL_CHARS ? compressed : '');
          return;
        }
        resolve('');
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve('');
      };
      img.src = objectUrl;
      return;
    }

    if (file.size > 580 * 1024) {
      resolve('');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.length <= MAX_FIRESTORE_DATAURL_CHARS ? result : '');
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const MAINTENANCE_ITEMS = [
  'Vigilancia 24/7',
  'Limpieza áreas comunes',
  'Agua del departamento',
  'Ascensor y bomba',
  'Áreas comunes / Gym',
  'Arbitrios municipales',
];

const UTILITY_OPTIONS = [
  'Luz independiente',
  'Agua con medidor propio',
  'Gas natural Cálidda',
  'Terma instalada',
];

export const RentalAuthorizationModal: React.FC<RentalAuthorizationModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { user, profile, logActivity } = useAuth();

  // Owner & Apartment basic info
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('+51 ');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [apartmentSubtype, setApartmentSubtype] = useState<
    'Departamento flat' | 'Dúplex' | 'Penthouse' | 'Minidepartamento / Estudio' | 'Loft'
  >('Departamento flat');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'PEN'>('USD');
  const [monthlyRent, setMonthlyRent] = useState('');

  // Maintenance & Apartment Conditions
  const [maintenanceCurrency, setMaintenanceCurrency] = useState<'PEN' | 'USD'>('PEN');
  const [maintenanceFee, setMaintenanceFee] = useState('');
  const [selectedMaintItems, setSelectedMaintItems] = useState<string[]>([
    'Vigilancia 24/7',
    'Limpieza áreas comunes',
  ]);
  const [selectedUtilities, setSelectedUtilities] = useState<string[]>(['Luz independiente']);
  const [floorNumber, setFloorNumber] = useState('');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [parkingSpots, setParkingSpots] = useState('1 cochera');
  const [furnishedStatus, setFurnishedStatus] = useState<
    'Sin amoblar' | 'Semiamoblado / Línea blanca' | 'Totalmente amoblado'
  >('Sin amoblar');
  const [petsAllowed, setPetsAllowed] = useState<'Sí' | 'No' | 'A consultar'>('A consultar');
  const [leaseTerms, setLeaseTerms] = useState('2x1 (2 meses garantía + 1 mes adelanto) · Mínimo 1 año');

  // Exclusivity & notes
  const [exclusivityType, setExclusivityType] = useState<'exclusiva' | 'simple'>('exclusiva');
  const [notes, setNotes] = useState('');

  // Files state
  const [hrPuFiles, setHrPuFiles] = useState<UploadedDocItem[]>([]);
  const [copiaLiteralFiles, setCopiaLiteralFiles] = useState<UploadedDocItem[]>([]);
  const [dniCeFiles, setDniCeFiles] = useState<UploadedDocItem[]>([]);
  const [propertyPhotos, setPropertyPhotos] = useState<UploadedDocItem[]>([]);
  const [authFiles, setAuthFiles] = useState<UploadedDocItem[]>([]);

  // Help & Terms state
  const [openHelp, setOpenHelp] = useState<DocCategory | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showFullTerms, setShowFullTerms] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedRefCode, setSubmittedRefCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      if (profile) {
        if (profile.displayName && !ownerName) setOwnerName(profile.displayName);
        if (profile.phone && ownerPhone === '+51 ') setOwnerPhone(profile.phone);
        if (profile.email && !ownerEmail) setOwnerEmail(profile.email);
      } else if (user) {
        if (user.displayName && !ownerName) setOwnerName(user.displayName);
        if (user.email && !ownerEmail) setOwnerEmail(user.email);
      }
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, profile, user]);

  if (!isOpen) return null;

  const toggleMaintItem = (item: string) => {
    setSelectedMaintItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleUtilityItem = (item: string) => {
    setSelectedUtilities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleToggleHelp = (category: DocCategory) => {
    setOpenHelp((prev) => (prev === category ? null : category));
  };

  const handleFilesAdded = (category: DocCategory, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage('');

    const newItems: UploadedDocItem[] = Array.from(fileList).map((file) => ({
      id: `${category}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      name: file.name,
      sizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
    }));

    if (category === 'hr_pu') {
      setHrPuFiles((prev) => [...prev, ...newItems]);
    } else if (category === 'copia_literal') {
      setCopiaLiteralFiles((prev) => [...prev, ...newItems]);
    } else if (category === 'dni_ce') {
      setDniCeFiles((prev) => [...prev, ...newItems]);
    } else if (category === 'fotos') {
      setPropertyPhotos((prev) => [...prev, ...newItems]);
    } else {
      setAuthFiles((prev) => [...prev, ...newItems]);
    }
  };

  const handleRemoveFile = (category: DocCategory, fileId: string) => {
    const revokeMatch = (list: UploadedDocItem[]) => {
      const target = list.find((f) => f.id === fileId);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return list.filter((f) => f.id !== fileId);
    };

    if (category === 'hr_pu') {
      setHrPuFiles(revokeMatch);
    } else if (category === 'copia_literal') {
      setCopiaLiteralFiles(revokeMatch);
    } else if (category === 'dni_ce') {
      setDniCeFiles(revokeMatch);
    } else if (category === 'fotos') {
      setPropertyPhotos(revokeMatch);
    } else {
      setAuthFiles(revokeMatch);
    }
  };

  const handleDownloadAuthorizationTemplate = () => {
    const todayFormatted = new Date().toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
    const rentLabel = monthlyRent
      ? `${currency === 'USD' ? 'US$' : 'S/'} ${Number(monthlyRent).toLocaleString('en-US')} / mes`
      : '______________________ / mes';
    const maintLabel = maintenanceFee
      ? `${maintenanceCurrency === 'USD' ? 'US$' : 'S/'} ${Number(maintenanceFee).toLocaleString('en-US')} / mes`
      : '______________________';
    const modalityLabel =
      exclusivityType === 'exclusiva'
        ? 'AUTORIZACIÓN DE ALQUILER DE APARTAMENTO CON EXCLUSIVIDAD'
        : 'AUTORIZACIÓN DE ALQUILER DE APARTAMENTO SIMPLE (SIN EXCLUSIVIDAD)';

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${modalityLabel}</title>
        <style>
          body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; line-height: 1.55; padding: 32px; font-size: 11.5pt; }
          h1 { color: #153346; font-size: 15.5pt; text-align: center; margin-bottom: 4px; text-transform: uppercase; }
          .subtitle { text-align: center; color: #A8492E; font-weight: bold; font-size: 10.5pt; margin-bottom: 22px; }
          .box { border: 1px solid #e5d9c6; background: #faf7f2; padding: 14px; border-radius: 6px; margin-bottom: 16px; }
          p { margin-bottom: 11px; text-align: justify; }
          .sig-grid { width: 100%; margin-top: 44px; border-collapse: collapse; }
          .sig-cell { width: 50%; text-align: center; vertical-align: top; padding: 12px; }
          .line { border-top: 1px solid #334155; width: 80%; margin: 0 auto 8px auto; }
        </style>
      </head>
      <body>
        <h1>${modalityLabel}</h1>
        <div class="subtitle">GONZALO CHOCANO — ASESOR INMOBILIARIO INDEPENDIENTE</div>

        <p>Conste por el presente documento la autorización de intermediación para arrendamiento que otorgan:</p>

        <div class="box">
          <strong>1. DATOS DEL PROPIETARIO / ARRENDADOR:</strong><br/>
          Nombre completo / Razón Social: <strong>${ownerName.trim() || '________________________________________'}</strong><br/>
          DNI / RUC: ________________________ &nbsp;&nbsp; Teléfono: <strong>${ownerPhone.trim() || '___________________'}</strong><br/>
          Correo electrónico: <strong>${ownerEmail.trim() || '_______________________________'}</strong>
        </div>

        <div class="box">
          <strong>2. DATOS DEL APARTAMENTO Y MANTENIMIENTO:</strong><br/>
          Tipo de apartamento: <strong>${apartmentSubtype}</strong> &nbsp;|&nbsp; Piso: <strong>${floorNumber.trim() || '______'}</strong><br/>
          Dirección / Edificio: <strong>${location.trim() || '________________________________________'}</strong><br/>
          Partida Electrónica SUNARP N°: ________________________<br/>
          Distribución: <strong>${bedrooms} dorms. / ${bathrooms} baños / ${parkingSpots}</strong> &nbsp;|&nbsp; Estado: <strong>${furnishedStatus}</strong><br/>
          Renta mensual pretendida: <strong>${rentLabel}</strong><br/>
          Cuota de mantenimiento aprox.: <strong>${maintLabel}</strong> (${selectedMaintItems.join(', ') || 'Estándar del edificio'})<br/>
          Servicios: <strong>${selectedUtilities.join(', ') || 'Según medidor'}</strong> &nbsp;|&nbsp; Mascotas: <strong>${petsAllowed}</strong><br/>
          Condiciones de alquiler: <strong>${leaseTerms}</strong>
        </div>

        <p><strong>3. OBJETO Y MODALIDAD:</strong> El/Los PROPIETARIO(S) autorizan al Asesor Inmobiliario <strong>Gonzalo Chocano</strong> a promocionar, exhibir a postulantes previamente filtrados, verificar antecedentes crediticios/laborales y gestionar propuestas de arrendamiento para el apartamento descrito bajo la modalidad de <strong>${
          exclusivityType === 'exclusiva' ? 'EXCLUSIVIDAD' : 'AUTORIZACIÓN SIMPLE'
        }</strong> por un plazo inicial de <strong>60 días calendario</strong>.</p>

        <p><strong>4. DOCUMENTACIÓN Y TITULARIDAD:</strong> El/Los PROPIETARIO(S) declaran que el HR, PU y Copia Literal adjuntos acreditan su facultad legal para arrendar el apartamento y que los montos de mantenimiento y servicios declarados son verídicos.</p>

        <p><strong>5. HONORARIOS PROFESIONALES:</strong> La comisión por intermediación de alquiler será equivalente a <strong>un (01) mes de renta</strong> por contrato anual (o proporción pactada por escrito), exigible únicamente al suscribirse el contrato de arrendamiento y hacerse efectivos los pagos de garantía y adelanto.</p>

        <p style="margin-top: 18px;">Lima, ${todayFormatted}.</p>

        <table class="sig-grid">
          <tr>
            <td class="sig-cell">
              <div class="line"></div>
              <strong>EL/LOS PROPIETARIO(S)</strong><br/>
              Nombre: ${ownerName.trim() || '____________________'}<br/>
              DNI N°: ____________________
            </td>
            <td class="sig-cell">
              <div class="line"></div>
              <strong>GONZALO CHOCANO</strong><br/>
              Asesor Inmobiliario<br/>
              Tel: +51 950 738 980
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Autorizacion_Alquiler_Apartamento_${exclusivityType === 'exclusiva' ? 'Exclusividad' : 'Simple'}_Gonzalo_Chocano.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const parsedRent = parseFloat(monthlyRent.replace(/[^0-9.]/g, ''));
    const parsedMaint = maintenanceFee.trim()
      ? parseFloat(maintenanceFee.replace(/[^0-9.]/g, ''))
      : 0;

    if (!ownerName.trim()) {
      setErrorMessage('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!ownerPhone.trim() || ownerPhone.trim() === '+51') {
      setErrorMessage('Por favor ingresa un número de teléfono o WhatsApp válido.');
      return;
    }
    if (!location.trim()) {
      setErrorMessage('Por favor indica el distrito y ubicación/edificio del apartamento.');
      return;
    }
    if (isNaN(parsedRent) || parsedRent <= 0) {
      setErrorMessage('Por favor ingresa un monto de renta mensual válido mayor a 0.');
      return;
    }
    if (isNaN(parsedMaint) || parsedMaint < 0) {
      setErrorMessage('Por favor ingresa un monto de mantenimiento válido (0 si no aplica).');
      return;
    }
    if (hrPuFiles.length === 0) {
      setErrorMessage('Por favor sube al menos un archivo en el apartado de HR y PU.');
      return;
    }
    if (copiaLiteralFiles.length === 0) {
      setErrorMessage('Por favor sube tu Copia Literal / CRI de SUNARP.');
      return;
    }
    if (dniCeFiles.length === 0) {
      setErrorMessage(
        'Por favor sube una foto o copia legible de tu DNI o Carné de Extranjería (ambas caras).'
      );
      return;
    }
    if (propertyPhotos.length === 0) {
      setErrorMessage('Por favor sube al menos una foto de tu apartamento.');
      return;
    }
    if (authFiles.length === 0) {
      setErrorMessage('Por favor sube el documento de Autorización o Exclusividad firmado.');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('Debes aceptar los Términos y Condiciones para enviar tu autorización.');
      return;
    }

    setIsSubmitting(true);

    const authId = `rent_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();
    const allFiles: { category: DocCategory; item: UploadedDocItem }[] = [
      ...hrPuFiles.map((item) => ({ category: 'hr_pu' as const, item })),
      ...copiaLiteralFiles.map((item) => ({ category: 'copia_literal' as const, item })),
      ...dniCeFiles.map((item) => ({ category: 'dni_ce' as const, item })),
      ...propertyPhotos.map((item) => ({ category: 'fotos' as const, item })),
      ...authFiles.map((item) => ({ category: 'autorizacion' as const, item })),
    ];

    const fileNamesSummary = allFiles
      .map(({ category, item }) => `[${category}] ${item.name}`)
      .join(' | ')
      .slice(0, 600);

    const payload = {
      userId: auth.currentUser?.uid || 'guest',
      ownerName: ownerName.trim().slice(0, 120),
      ownerPhone: ownerPhone.trim().slice(0, 30),
      ownerEmail: ownerEmail.trim().slice(0, 120),
      apartmentSubtype,
      location: location.trim().slice(0, 200),
      currency,
      monthlyRent: parsedRent,
      maintenanceCurrency,
      maintenanceFee: parsedMaint,
      maintenanceIncludes: (selectedMaintItems.join(', ') || 'Estándar del edificio').slice(0, 250),
      utilitiesInfo: (selectedUtilities.join(', ') || 'Por confirmar').slice(0, 200),
      floorNumber: (floorNumber.trim() || 'Por confirmar').slice(0, 40),
      bedrooms,
      bathrooms,
      parkingSpots,
      furnishedStatus,
      petsAllowed,
      leaseTerms: leaseTerms.slice(0, 100),
      exclusivityType,
      notes: notes.trim().slice(0, 500),
      termsAccepted: true,
      status: 'pending' as const,
      fileCount: allFiles.length,
      fileNames: fileNamesSummary,
      createdAt: nowIso,
    };

    try {
      await setDoc(doc(db, 'rentalAuthorizations', authId), payload);

      for (const { category, item } of allFiles) {
        const safeDataUrl = await fileToSafeDataUrl(item.file);
        const fileDocId = `f_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await setDoc(doc(db, 'rentalAuthorizations', authId, 'files', fileDocId), {
          category,
          fileName: item.name.slice(0, 200),
          mimeType: item.mimeType.slice(0, 120),
          sizeBytes: item.sizeBytes,
          dataUrl: safeDataUrl,
          createdAt: nowIso,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        try {
          handleFirestoreError(err, OperationType.WRITE, `rentalAuthorizations/${authId}`);
        } catch (wrappedErr) {
          console.warn('Firestore rules error logged:', wrappedErr);
        }
      }
      try {
        const localKey = 'gonzalo_chocano_rental_authorizations';
        const existing = JSON.parse(localStorage.getItem(localKey) || '[]');
        localStorage.setItem(localKey, JSON.stringify([{ id: authId, ...payload }, ...existing]));
      } catch {
        // ignore storage errors
      }
    }

    try {
      const formData = new FormData();
      formData.append(
        '_subject',
        `Nueva Autorización de Alquiler Apartamento (${apartmentSubtype}) - ${ownerName.trim()}`
      );
      formData.append('Propietario', ownerName.trim());
      formData.append('Teléfono / WhatsApp', ownerPhone.trim());
      formData.append('Correo', ownerEmail.trim() || 'No indicado');
      formData.append('Tipo de apartamento', apartmentSubtype);
      formData.append('Ubicación / Edificio', location.trim());
      formData.append(
        'Renta mensual',
        `${currency === 'USD' ? 'US$' : 'S/'} ${parsedRent.toLocaleString('en-US')} / mes`
      );
      formData.append(
        'Mantenimiento mensual',
        `${maintenanceCurrency === 'USD' ? 'US$' : 'S/'} ${parsedMaint.toLocaleString('en-US')} / mes (${selectedMaintItems.join(', ')})`
      );
      formData.append('Servicios', selectedUtilities.join(', '));
      formData.append(
        'Distribución y piso',
        `Piso ${floorNumber || 'N/D'} · ${bedrooms} dorms · ${bathrooms} baños · ${parkingSpots}`
      );
      formData.append('Amoblado', furnishedStatus);
      formData.append('Mascotas', petsAllowed);
      formData.append('Condiciones contrato', leaseTerms);
      formData.append(
        'Modalidad',
        exclusivityType === 'exclusiva' ? 'Con Exclusividad' : 'Autorización Simple'
      );
      formData.append('Observaciones', notes.trim() || 'Ninguna');

      allFiles.forEach(({ category, item }, idx) => {
        formData.append(`archivo_${idx + 1}_${category}`, item.file, item.name);
      });

      await fetch(`https://formsubmit.co/ajax/${siteData.agent.email}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
    } catch (err) {
      console.warn('FormSubmit rental multipart fallback:', err);
    }

    setSubmittedRefCode(authId.slice(-6).toUpperCase());
    setIsSubmitting(false);
    setIsSubmitted(true);
  };

  const handleResetAndClose = () => {
    [...hrPuFiles, ...copiaLiteralFiles, ...dniCeFiles, ...propertyPhotos, ...authFiles].forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setIsSubmitted(false);
    setErrorMessage('');
    setOpenHelp(null);
    setHrPuFiles([]);
    setCopiaLiteralFiles([]);
    setDniCeFiles([]);
    setPropertyPhotos([]);
    setAuthFiles([]);
    setTermsAccepted(false);
    setShowFullTerms(false);
    setMonthlyRent('');
    setMaintenanceFee('');
    setLocation('');
    setFloorNumber('');
    setNotes('');
    onClose();
  };

  const whatsappSummaryUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    `Hola Gonzalo, acabo de enviarte mi autorización para alquilar mi ${apartmentSubtype} en ${location.trim() || 'Lima'} (${
      currency === 'USD' ? 'US$' : 'S/'
    } ${monthlyRent}/mes, mantenimiento aprox. ${
      maintenanceCurrency === 'USD' ? 'US$' : 'S/'
    } ${maintenanceFee || '0'}). Código de expediente: ${submittedRefCode}. Adjunté HR/PU, Copia Literal, DNI/Carné de Extranjería, ${propertyPhotos.length} foto(s) y la Autorización firmada.`
  )}`;

  const renderHelpPanel = (category: DocCategory) => {
    if (openHelp !== category) return null;

    const helpContent: Record<
      DocCategory,
      { title: string; purpose: string; whatItIs: string; howToVerify: string[] }
    > = {
      hr_pu: {
        title: 'Guía rápida: HR y PU (Autovalúo del Apartamento)',
        purpose:
          'Acredita ante el inquilino y la notaría que el apartamento está declarado en la municipalidad a nombre del propietario y permite verificar área y uso residencial.',
        whatItIs:
          'Las hojas HR (Hoja Resumen) y PU (Predio Urbano) del año vigente emitidas por la municipalidad distrital.',
        howToVerify: [
          'Verifica que correspondan al año en curso.',
          'Confirma que figure el nombre del propietario, el número de departamento/interior y cochera (si incluye).',
          'Asegúrate de que las páginas estén completas, claras y sin recortes.',
        ],
      },
      copia_literal: {
        title: 'Guía rápida: Copia Literal / CRI (SUNARP)',
        purpose:
          'Es indispensable en alquileres para demostrar ante el inquilino que quien firma el contrato es el verdadero propietario registral o apoderado autorizado.',
        whatItIs:
          'La Copia Literal de la Partida Electrónica del apartamento emitida por SUNARP.',
        howToVerify: [
          'Debe incluir el número de Partida Electrónica del departamento (y de la cochera si tiene partida independiente).',
          'Idealmente con fecha de emisión reciente (menor a 30 días).',
          'Revisa que todos los asientos estén legibles y completos.',
        ],
      },
      dni_ce: {
        title: 'Guía rápida: DNI o Carné de Extranjería',
        purpose:
          'Permite comprobar que el propietario que autoriza el alquiler coincide con el titular registral de SUNARP y preparar formalmente el contrato de arrendamiento.',
        whatItIs:
          'Fotografía o copia escaneada legible de ambas caras (anverso y reverso) del DNI o Carné de Extranjería vigente del propietario.',
        howToVerify: [
          'Adjunta la parte frontal y el reverso (puedes subir 2 imágenes o 1 archivo PDF).',
          'Verifica que los nombres, número de documento y firma se lean nítidamente y sin recortes.',
          'Si existen copropietarios o cónyuge en la partida, incluye también sus documentos.',
        ],
      },
      fotos: {
        title: 'Guía rápida: Fotos del Apartamento',
        purpose:
          'Los buenos inquilinos deciden qué departamentos visitar según sus fotos; mostrar ambientes luminosos acelera el cierre del alquiler.',
        whatItIs:
          'Fotografías actuales de la sala-comedor, cocina (indicando si tiene línea blanca), dormitorios, baños, balcón, fachada del edificio y áreas comunes.',
        howToVerify: [
          'Tómalas de día con luces encendidas y cortinas abiertas.',
          'Asegúrate de que los ambientes se vean ordenados y despejados.',
          'Si el edificio tiene lobby, piscina o gimnasio, agrega 1 o 2 fotos de esas áreas.',
        ],
      },
      autorizacion: {
        title: 'Guía rápida: Autorización de Alquiler / Exclusividad',
        purpose:
          'Autoriza formalmente a Gonzalo Chocano, tu asesor inmobiliario, a publicar el apartamento, filtrar postulantes (Infocorp y boletas) y coordinar la firma del contrato.',
        whatItIs:
          'El formato de autorización de alquiler descargado abajo, completado y firmado por el propietario.',
        howToVerify: [
          'Descarga la plantilla prellenada con los datos de renta, mantenimiento y reglas del apartamento.',
          'Fírmala con tu DNI (deben firmar todos los copropietarios si hubiera más de uno).',
          'Sube la foto o PDF nítido donde se distinga claramente la firma y fecha.',
        ],
      },
    };

    const info = helpContent[category];

    return (
      <div className="mt-2.5 p-3.5 rounded-xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] text-xs text-slate-700 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[var(--azul)]">{info.title}</span>
          <button
            type="button"
            onClick={() => setOpenHelp(null)}
            className="text-slate-400 hover:text-[var(--azul)] p-0.5 cursor-pointer"
            aria-label="Cerrar guía"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <p className="leading-relaxed">
          <strong className="text-slate-900">¿Para qué sirve?</strong> {info.purpose}
        </p>
        <p className="leading-relaxed">
          <strong className="text-slate-900">¿Qué estás subiendo?</strong> {info.whatItIs}
        </p>
        <div>
          <strong className="text-slate-900 block mb-1">¿Cómo saber si lo que subes está bien?</strong>
          <ul className="space-y-1 pl-1">
            {info.howToVerify.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--verde)] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  };

  const renderFileList = (category: DocCategory, items: UploadedDocItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="mt-2.5 space-y-1.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-[var(--arena-borde)] text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[var(--azul)] shrink-0" />
              <span className="font-semibold text-slate-800 truncate">{item.name}</span>
              <span className="text-[11px] text-slate-400 shrink-0">({formatBytes(item.sizeBytes)})</span>
            </div>
            <button
              type="button"
              onClick={() => handleRemoveFile(category, item.id)}
              className="p-1 rounded-lg text-slate-400 hover:text-[var(--terracota)] hover:bg-[var(--terracota-suave)] transition-colors shrink-0 cursor-pointer"
              title="Quitar archivo"
              aria-label="Quitar archivo"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={handleResetAndClose}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[92dvh] flex flex-col shadow-2xl border border-[var(--arena-borde)] overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Autorización para alquilar apartamento"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--verde-suave)] text-[var(--verde)] flex items-center justify-center shrink-0 border border-[var(--verde)]/25">
              <Building2 className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                Autorización para Alquilar tu Apartamento
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Envía renta, mantenimiento, HR/PU, Copia Literal, DNI/C.E., fotos y carta firmada
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-w-[40px] min-h-[40px] p-2 rounded-full text-slate-400 hover:text-[var(--azul)] hover:bg-[var(--arena-suave)] transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6">
          {isSubmitted ? (
            <div className="text-center py-8 sm:py-10 animate-in fade-in space-y-5">
              <div className="w-16 h-16 rounded-full bg-[var(--verde-suave)] text-[var(--verde)] flex items-center justify-center mx-auto border border-[var(--verde)]/25">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-[var(--verde-suave)] text-[var(--verde)] text-xs font-bold mb-2">
                  Expediente Alquiler N° {submittedRefCode}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--azul)]">
                  ¡Autorización de alquiler enviada con éxito!
                </h3>
                <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto mt-2 leading-relaxed">
                  Gonzalo Chocano recibió los datos de tu <strong>{apartmentSubtype}</strong> en{' '}
                  <strong>{location}</strong> junto con el detalle de mantenimiento, documentos (HR/PU, Copia Literal, DNI/C.E.), fotos y autorización firmada.
                </p>
              </div>

              <div className="max-w-md mx-auto p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Renta mensual:</span>
                  <strong className="text-[var(--azul)]">
                    {currency === 'USD' ? 'US$' : 'S/'} {Number(monthlyRent).toLocaleString('en-US')} / mes
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mantenimiento edificio:</span>
                  <strong className="text-slate-900">
                    {maintenanceCurrency === 'USD' ? 'US$' : 'S/'}{' '}
                    {Number(maintenanceFee || 0).toLocaleString('en-US')} / mes
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Modalidad:</span>
                  <strong className="text-slate-900">
                    {exclusivityType === 'exclusiva' ? 'Con Exclusividad' : 'Autorización Simple'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Archivos adjuntados:</span>
                  <strong className="text-slate-900">
                    {hrPuFiles.length +
                      copiaLiteralFiles.length +
                      dniCeFiles.length +
                      propertyPhotos.length +
                      authFiles.length}{' '}
                    archivo(s)
                  </strong>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={whatsappSummaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logActivity({
                      eventType: 'whatsapp_click',
                      summary: `Clic en WhatsApp tras Autorización de Alquiler (${submittedRefCode})`,
                      section: 'Servicios · Autorización de Alquiler',
                    })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirmar envío por WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[var(--arena-suave)] hover:bg-[var(--arena)] text-[var(--azul)] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Volver al sitio
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/30 text-[var(--terracota)] text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* 1. Datos del Apartamento y Propietario */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                  1. Datos del Apartamento y Propietario
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo de apartamento *
                    </label>
                    <select
                      value={apartmentSubtype}
                      onChange={(e) =>
                        setApartmentSubtype(
                          e.target.value as
                            | 'Departamento flat'
                            | 'Dúplex'
                            | 'Penthouse'
                            | 'Minidepartamento / Estudio'
                            | 'Loft'
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden cursor-pointer"
                    >
                      <option value="Departamento flat">Departamento flat</option>
                      <option value="Dúplex">Dúplex</option>
                      <option value="Penthouse">Penthouse</option>
                      <option value="Minidepartamento / Estudio">Minidepartamento / Estudio</option>
                      <option value="Loft">Loft</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Renta mensual pretendida *
                      </label>
                      <div className="flex items-center gap-1 bg-[var(--arena-suave)] p-0.5 rounded-lg text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setCurrency('USD')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                            currency === 'USD' ? 'bg-white text-[var(--azul)] shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          US$
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrency('PEN')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                            currency === 'PEN' ? 'bg-white text-[var(--azul)] shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          S/
                        </button>
                      </div>
                    </div>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder={`Ej. ${currency === 'USD' ? '1200' : '3800'} / mes`}
                      value={monthlyRent}
                      onChange={(e) => setMonthlyRent(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Distrito, edificio y dirección aproximada *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Ej. Av. San Borja Sur cdra. 4, San Borja"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre del propietario *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      placeholder="Nombre completo"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={30}
                      placeholder="+51 987 654 321"
                      value={ownerPhone}
                      onChange={(e) => setOwnerPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      maxLength={120}
                      placeholder="correo@ejemplo.com"
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Mantenimiento, Servicios y Reglas del Edificio */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--verde-suave)] border border-[var(--verde)]/25 space-y-4">
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[var(--verde)] shrink-0" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--verde)]">
                    2. Mantenimiento, Servicios y Condiciones del Apartamento
                  </h3>
                </div>

                {/* Cuota de mantenimiento y Piso */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Cuota de mantenimiento mensual *
                      </label>
                      <div className="flex items-center gap-1 bg-white border border-[var(--arena-borde)] p-0.5 rounded-lg text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setMaintenanceCurrency('PEN')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                            maintenanceCurrency === 'PEN'
                              ? 'bg-[var(--verde)] text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          S/
                        </button>
                        <button
                          type="button"
                          onClick={() => setMaintenanceCurrency('USD')}
                          className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                            maintenanceCurrency === 'USD'
                              ? 'bg-[var(--verde)] text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          US$
                        </button>
                      </div>
                    </div>
                    <input
                      type="number"
                      min="0"
                      required
                      placeholder={`Ej. ${maintenanceCurrency === 'PEN' ? '380' : '110'} / mes (0 si no hay)`}
                      value={maintenanceFee}
                      onChange={(e) => setMaintenanceFee(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--verde)] focus:ring-2 focus:ring-[var(--verde)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      N° de piso y ascensor
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      placeholder="Ej. Piso 6 con ascensor"
                      value={floorNumber}
                      onChange={(e) => setFloorNumber(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--verde)] focus:ring-2 focus:ring-[var(--verde)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>
                </div>

                {/* Qué incluye el mantenimiento */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    ¿Qué incluye el mantenimiento del edificio?
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {MAINTENANCE_ITEMS.map((item) => {
                      const active = selectedMaintItems.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleMaintItem(item)}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-white border-[var(--verde)] text-[var(--verde)] shadow-2xs'
                              : 'bg-white border-[var(--arena-borde)] text-slate-600 hover:border-[var(--verde)]/40'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                              active
                                ? 'bg-[var(--verde)] border-[var(--verde)] text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate">{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Servicios independientes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Medidores y servicios del departamento
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {UTILITY_OPTIONS.map((item) => {
                      const active = selectedUtilities.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleUtilityItem(item)}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'bg-white border-[var(--azul)] text-[var(--azul)] shadow-2xs'
                              : 'bg-white border-[var(--arena-borde)] text-slate-600 hover:border-[var(--azul)]/40'
                          }`}
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                              active
                                ? 'bg-[var(--azul)] border-[var(--azul)] text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate">{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Distribución, Amoblado, Mascotas y Garantía */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Dormitorios
                    </label>
                    <select
                      value={bedrooms}
                      onChange={(e) => setBedrooms(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="1">1 dorm.</option>
                      <option value="2">2 dorms.</option>
                      <option value="3">3 dorms.</option>
                      <option value="4+">4+ dorms.</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Baños
                    </label>
                    <select
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="1">1 baño</option>
                      <option value="2">2 baños</option>
                      <option value="3+">3+ baños</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Cochera / Depósito
                    </label>
                    <select
                      value={parkingSpots}
                      onChange={(e) => setParkingSpots(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="Sin cochera">Sin cochera</option>
                      <option value="1 cochera">1 cochera</option>
                      <option value="1 + depósito">1 + depósito</option>
                      <option value="2 cocheras">2 cocheras</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Equipamiento / Amoblado
                    </label>
                    <select
                      value={furnishedStatus}
                      onChange={(e) =>
                        setFurnishedStatus(
                          e.target.value as
                            | 'Sin amoblar'
                            | 'Semiamoblado / Línea blanca'
                            | 'Totalmente amoblado'
                        )
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="Sin amoblar">Sin amoblar</option>
                      <option value="Semiamoblado / Línea blanca">Línea blanca / Semi</option>
                      <option value="Totalmente amoblado">Totalmente amoblado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      ¿Acepta mascotas?
                    </label>
                    <select
                      value={petsAllowed}
                      onChange={(e) =>
                        setPetsAllowed(e.target.value as 'Sí' | 'No' | 'A consultar')
                      }
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="Sí">Sí (Pet friendly)</option>
                      <option value="No">No acepta</option>
                      <option value="A consultar">A consultar (pequeña)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Garantía y plazo
                    </label>
                    <select
                      value={leaseTerms}
                      onChange={(e) => setLeaseTerms(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--arena-borde)] bg-white text-base sm:text-xs text-slate-900 cursor-pointer"
                    >
                      <option value="2x1 (2 meses garantía + 1 mes adelanto) · Mínimo 1 año">
                        2x1 · Mínimo 1 año
                      </option>
                      <option value="1x1 (1 mes garantía + 1 mes adelanto) · Mínimo 1 año">
                        1x1 · Mínimo 1 año
                      </option>
                      <option value="2x1 · Contrato mínimo 6 meses">
                        2x1 · Mínimo 6 meses
                      </option>
                      <option value="A convenir con el inquilino">
                        A convenir
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 3. Tres Apartados de Documentación (HR/PU, Copia Literal y DNI/Carné de Extranjería) */}
              <div className="space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                  3. Documentos Legales y de Identidad (3 Apartados Requeridos)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Apartado A: HR y PU */}
                  <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[var(--azul)] block">
                            HR y PU (Autovalúo) *
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Hoja Resumen y Predio Urbano municipal
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleHelp('hr_pu')}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                            openHelp === 'hr_pu'
                              ? 'bg-[var(--azul)] text-white'
                              : 'bg-[var(--azul-claro)] text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                          }`}
                          title="Ver qué es HR/PU y cómo verificar que está bien"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>¿Qué es?</span>
                        </button>
                      </div>

                      {renderHelpPanel('hr_pu')}

                      <label className="mt-3 flex flex-col items-center justify-center p-4 border-2 border-dashed border-[var(--arena)] hover:border-[var(--azul)] rounded-xl bg-white hover:bg-[var(--arena-clara)] transition-colors cursor-pointer text-center">
                        <Upload className="w-5 h-5 text-[var(--azul)] mb-1.5" />
                        <span className="text-xs font-bold text-slate-800">
                          Subir archivos HR y PU
                        </span>
                        <span className="text-[11px] text-slate-400 mt-0.5">
                          PDF, JPG o PNG (puedes elegir varios)
                        </span>
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) => {
                            handleFilesAdded('hr_pu', e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {renderFileList('hr_pu', hrPuFiles)}
                  </div>

                  {/* Apartado B: Copia Literal */}
                  <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-xs sm:text-sm font-bold text-[var(--azul)] block">
                            Copia Literal / CRI *
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Partida Registral emitida por SUNARP
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleHelp('copia_literal')}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                            openHelp === 'copia_literal'
                              ? 'bg-[var(--azul)] text-white'
                              : 'bg-[var(--azul-claro)] text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                          }`}
                          title="Ver qué es Copia Literal y cómo verificar que está bien"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>¿Qué es?</span>
                        </button>
                      </div>

                      {renderHelpPanel('copia_literal')}

                      <label className="mt-3 flex flex-col items-center justify-center p-4 border-2 border-dashed border-[var(--arena)] hover:border-[var(--azul)] rounded-xl bg-white hover:bg-[var(--arena-clara)] transition-colors cursor-pointer text-center">
                        <Upload className="w-5 h-5 text-[var(--azul)] mb-1.5" />
                        <span className="text-xs font-bold text-slate-800">
                          Subir Copia Literal
                        </span>
                        <span className="text-[11px] text-slate-400 mt-0.5">
                          PDF, JPG o PNG (partida completa)
                        </span>
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) => {
                            handleFilesAdded('copia_literal', e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>

                    {renderFileList('copia_literal', copiaLiteralFiles)}
                  </div>
                </div>

                {/* Apartado C: DNI o Carné de Extranjería */}
                <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-xs sm:text-sm font-bold text-[var(--azul)] block">
                          DNI o Carné de Extranjería del Propietario *
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Ambas caras legibles (anverso y reverso) para validación de titularidad
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleHelp('dni_ce')}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                          openHelp === 'dni_ce'
                            ? 'bg-[var(--azul)] text-white'
                            : 'bg-[var(--azul-claro)] text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                        }`}
                        title="Ver guía sobre DNI o Carné de Extranjería"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>¿Qué es?</span>
                      </button>
                    </div>

                    {renderHelpPanel('dni_ce')}

                    <label className="mt-3 flex flex-col items-center justify-center p-4 border-2 border-dashed border-[var(--arena)] hover:border-[var(--azul)] rounded-xl bg-white hover:bg-[var(--arena-clara)] transition-colors cursor-pointer text-center">
                      <IdCard className="w-5 h-5 text-[var(--azul)] mb-1.5" />
                      <span className="text-xs font-bold text-slate-800">
                        Subir DNI o Carné de Extranjería
                      </span>
                      <span className="text-[11px] text-slate-400 mt-0.5">
                        PDF, JPG o PNG (puedes subir frontal y reverso o ambos titulares)
                      </span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => {
                          handleFilesAdded('dni_ce', e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {renderFileList('dni_ce', dniCeFiles)}
                </div>
              </div>

              {/* 4. Fotos del Apartamento */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                      4. Fotos del Apartamento y Áreas Comunes *
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Sube fotos actuales de sala, cocina, dormitorios, baños, vista o áreas del edificio.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleHelp('fotos')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                      openHelp === 'fotos'
                        ? 'bg-[var(--azul)] text-white'
                        : 'bg-[var(--azul-claro)] text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                    }`}
                    title="Ver qué fotos subir y cómo saber si están bien"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>¿Qué es?</span>
                  </button>
                </div>

                {renderHelpPanel('fotos')}

                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[var(--arena)] hover:border-[var(--azul)] rounded-xl bg-white hover:bg-[var(--arena-clara)] transition-colors cursor-pointer text-center">
                  <Camera className="w-5 h-5 text-[var(--azul)] mb-1.5" />
                  <span className="text-xs font-bold text-slate-800">
                    Subir fotos del apartamento
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    JPG, PNG o WEBP (puedes seleccionar varias fotos a la vez)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleFilesAdded('fotos', e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {propertyPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {propertyPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group rounded-xl overflow-hidden border border-[var(--arena-borde)] bg-white shadow-2xs"
                      >
                        {photo.previewUrl ? (
                          <img
                            src={photo.previewUrl}
                            alt={photo.name}
                            decoding="async"
                            className="w-full h-24 object-cover"
                          />
                        ) : (
                          <div className="w-full h-24 flex items-center justify-center bg-[var(--arena-clara)] text-slate-400">
                            <Camera className="w-5 h-5" />
                          </div>
                        )}
                        <div className="px-2 py-1 text-[10px] text-slate-600 truncate bg-white border-t border-[var(--arena-borde)]">
                          {photo.name}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile('fotos', photo.id)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-full bg-[var(--azul)]/80 hover:bg-[var(--terracota)] text-white transition-colors cursor-pointer"
                          title="Quitar foto"
                          aria-label="Quitar foto"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 5. Autorización de Alquiler / Exclusividad */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                      5. Autorización de Alquiler / Exclusividad *
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Descarga el formato de alquiler, fírmalo y vuelve a subirlo en este apartado.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleHelp('autorizacion')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors shrink-0 cursor-pointer ${
                      openHelp === 'autorizacion'
                        ? 'bg-[var(--azul)] text-white'
                        : 'bg-white border border-[var(--arena-borde)] text-[var(--azul)] hover:bg-[var(--arena-suave)]'
                    }`}
                    title="Ver guía sobre la autorización y firma"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>¿Qué es?</span>
                  </button>
                </div>

                {renderHelpPanel('autorizacion')}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setExclusivityType('exclusiva')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      exclusivityType === 'exclusiva'
                        ? 'bg-white border-[var(--azul)] ring-2 ring-[var(--azul)]/15 shadow-2xs'
                        : 'bg-white border-[var(--arena-borde)] hover:border-[var(--azul)]/40'
                    }`}
                  >
                    <span className="text-xs font-bold text-[var(--azul)] block">
                      Con Exclusividad (Recomendado)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Difusión prioritaria, filtrado de inquilinos y atención personalizada
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExclusivityType('simple')}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      exclusivityType === 'simple'
                        ? 'bg-white border-[var(--azul)] ring-2 ring-[var(--azul)]/15 shadow-2xs'
                        : 'bg-white border-[var(--arena-borde)] hover:border-[var(--azul)]/40'
                    }`}
                  >
                    <span className="text-xs font-bold text-[var(--azul)] block">
                      Autorización Simple
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Promoción de alquiler sin exclusividad
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadAuthorizationTemplate}
                    className="flex items-center justify-center gap-2.5 p-3.5 rounded-xl bg-white border border-[var(--azul)]/40 hover:border-[var(--azul)] hover:bg-[var(--arena-clara)] text-[var(--azul)] text-xs font-bold transition-all shadow-2xs cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <div className="text-left">
                      <span className="block leading-tight">1. Descargar Autorización</span>
                      <span className="text-[10px] font-medium text-slate-500">
                        Incluye renta y mantenimiento
                      </span>
                    </div>
                  </button>

                  <label className="flex items-center justify-center gap-2.5 p-3.5 rounded-xl border-2 border-dashed border-[var(--azul)]/50 hover:border-[var(--azul)] bg-white hover:bg-[var(--arena-clara)] text-slate-800 text-xs font-bold transition-all cursor-pointer">
                    <Upload className="w-4 h-4 text-[var(--azul)] shrink-0" />
                    <div className="text-left">
                      <span className="block leading-tight">2. Subir Documento Firmado</span>
                      <span className="text-[10px] font-medium text-slate-500">
                        PDF, foto o escaneo con firma
                      </span>
                    </div>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        handleFilesAdded('autorizacion', e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {renderFileList('autorizacion', authFiles)}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Reglas del edificio o notas adicionales (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Ej. Horarios de mudanza del edificio, si incluye muebles o requisitos del perfil de inquilino..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden resize-none"
                  />
                </div>
              </div>

              {/* 6. Términos y Condiciones al Final */}
              <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--azul)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--oro)]" />
                    <span>6. Términos y Condiciones de Alquiler y Privacidad</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFullTerms((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--terracota)] hover:underline cursor-pointer"
                  >
                    <span>{showFullTerms ? 'Ocultar detalle' : 'Leer términos completos'}</span>
                    {showFullTerms ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {showFullTerms && (
                  <div className="p-3 rounded-xl bg-white border border-[var(--arena-borde)] text-[11px] text-slate-600 leading-relaxed max-h-40 overflow-y-auto space-y-2 animate-in fade-in">
                    <p>
                      <strong>1. Alcance de la Autorización:</strong> Autorizas a Gonzalo Chocano (Asesor Inmobiliario independiente) a promocionar tu apartamento, filtrar postulantes (evaluación crediticia, laboral e Infocorp) y coordinar visitas bajo la modalidad seleccionada.
                    </p>
                    <p>
                      <strong>2. Veracidad de Documentos y Mantenimiento:</strong> El propietario declara que la HR, PU, Copia Literal, fotografías, cuota de mantenimiento y reglas de convivencia informadas corresponden fielmente al apartamento.
                    </p>
                    <p>
                      <strong>3. Confidencialidad (Ley N° 29733):</strong> Tus documentos y datos personales son tratados por Gonzalo Chocano bajo estricta reserva únicamente para gestionar el arrendamiento seguro.
                    </p>
                    <p>
                      <strong>4. Honorarios por Éxito:</strong> No existen cobros adelantados por publicación o filtro; la comisión por intermediación de alquiler aplica únicamente al firmarse el contrato con el inquilino aprobado.
                    </p>
                  </div>
                )}

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-[var(--azul)] rounded border-slate-300 focus:ring-[var(--azul)] cursor-pointer"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    He leído y acepto los{' '}
                    <button
                      type="button"
                      onClick={() => setShowFullTerms(true)}
                      className="text-[var(--terracota)] font-bold hover:underline cursor-pointer"
                    >
                      Términos y Condiciones
                    </button>{' '}
                    de autorización de alquiler de apartamento y el tratamiento confidencial de mis documentos y fotos por Gonzalo Chocano (HR, PU, Copia Literal, DNI/Carné de Extranjería, Fotos y Autorización). *
                  </span>
                </label>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--azul)] hover:bg-[var(--azul-hover)] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Enviando expediente de alquiler...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Enviar Autorización de Alquiler</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
