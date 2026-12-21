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
  Tag,
  Camera,
  IdCard,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

interface SellAuthorizationModalProps {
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
    // Compress large images onto canvas so they fit cleanly in Firestore docs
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
      // Too large for Firestore document storage; still emailed via FormSubmit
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

export const SellAuthorizationModal: React.FC<SellAuthorizationModalProps> = ({ isOpen, onClose }) => {
  const { user, profile, logActivity } = useAuth();

  // Property & Owner form
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('+51 ');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [propertyType, setPropertyType] = useState<
    'Departamento' | 'Casa' | 'Terreno' | 'Local comercial' | 'Oficina'
  >('Departamento');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'PEN'>('USD');
  const [estimatedPrice, setEstimatedPrice] = useState('');
  const [exclusivityType, setExclusivityType] = useState<'exclusiva' | 'simple'>('exclusiva');
  const [notes, setNotes] = useState('');

  // Files state
  const [hrPuFiles, setHrPuFiles] = useState<UploadedDocItem[]>([]);
  const [copiaLiteralFiles, setCopiaLiteralFiles] = useState<UploadedDocItem[]>([]);
  const [dniCeFiles, setDniCeFiles] = useState<UploadedDocItem[]>([]);
  const [propertyPhotos, setPropertyPhotos] = useState<UploadedDocItem[]>([]);
  const [authFiles, setAuthFiles] = useState<UploadedDocItem[]>([]);

  // Help popovers state per upload section
  const [openHelp, setOpenHelp] = useState<DocCategory | null>(null);

  // Terms & conditions state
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
    const priceLabel = estimatedPrice
      ? `${currency === 'USD' ? 'US$' : 'S/'} ${Number(estimatedPrice).toLocaleString('en-US')}`
      : '______________________';
    const modalityLabel =
      exclusivityType === 'exclusiva'
        ? 'AUTORIZACIÓN DE CORRETAJE INMOBILIARIO CON EXCLUSIVIDAD'
        : 'AUTORIZACIÓN DE CORRETAJE INMOBILIARIO SIMPLE (SIN EXCLUSIVIDAD)';

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${modalityLabel}</title>
        <style>
          body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; line-height: 1.55; padding: 32px; font-size: 12pt; }
          h1 { color: #153346; font-size: 16pt; text-align: center; margin-bottom: 4px; text-transform: uppercase; }
          .subtitle { text-align: center; color: #A8492E; font-weight: bold; font-size: 10.5pt; margin-bottom: 24px; }
          .box { border: 1px solid #e5d9c6; background: #faf7f2; padding: 14px; border-radius: 6px; margin-bottom: 18px; }
          p { margin-bottom: 12px; text-align: justify; }
          .sig-grid { width: 100%; margin-top: 48px; border-collapse: collapse; }
          .sig-cell { width: 50%; text-align: center; vertical-align: top; padding: 12px; }
          .line { border-top: 1px solid #334155; width: 80%; margin: 0 auto 8px auto; }
        </style>
      </head>
      <body>
        <h1>${modalityLabel}</h1>
        <div class="subtitle">GONZALO CHOCANO — ASESOR INMOBILIARIO INDEPENDIENTE</div>

        <p>Conste por el presente documento la autorización de intermediación inmobiliaria que otorgan:</p>

        <div class="box">
          <strong>1. DATOS DEL PROPIETARIO(S):</strong><br/>
          Nombre completo / Razón Social: <strong>${ownerName.trim() || '________________________________________'}</strong><br/>
          DNI / RUC: ________________________ &nbsp;&nbsp; Teléfono: <strong>${ownerPhone.trim() || '___________________'}</strong><br/>
          Correo electrónico: <strong>${ownerEmail.trim() || '_______________________________'}</strong>
        </div>

        <div class="box">
          <strong>2. DATOS DEL INMUEBLE:</strong><br/>
          Tipo de propiedad: <strong>${propertyType}</strong><br/>
          Ubicación / Dirección: <strong>${location.trim() || '________________________________________'}</strong><br/>
          Partida Electrónica SUNARP N°: ________________________<br/>
          Precio referencial de venta: <strong>${priceLabel}</strong>
        </div>

        <p><strong>3. OBJETO Y MODALIDAD:</strong> El/Los PROPIETARIO(S) autorizan al Asesor Inmobiliario <strong>Gonzalo Chocano</strong> a promocionar, exhibir, publicitar y gestionar ofertas de compraventa para el inmueble descrito bajo la modalidad de <strong>${
          exclusivityType === 'exclusiva' ? 'EXCLUSIVIDAD' : 'AUTORIZACIÓN SIMPLE'
        }</strong> por un plazo inicial de <strong>90 días calendario</strong> a partir de la fecha de suscripción.</p>

        <p><strong>4. DOCUMENTACIÓN DE RESPALDO:</strong> El/Los PROPIETARIO(S) declaran que la Hoja Resumen (HR), Predio Urbano (PU) y la Copia Literal de SUNARP adjuntas corresponden al inmueble indicado y acreditan su titularidad registral y situación municipal actual.</p>

        <p><strong>5. HONORARIOS PROFESIONALES:</strong> La comisión por intermediación inmobiliaria será del <strong>5%</strong> (o porcentaje pactado por escrito) sobre el precio final de compraventa cerrado, la cual únicamente se devengará y abonará al momento de concretarse la transferencia exitosa del inmueble (firma de minuta / escritura pública con entrega de arras o pago).</p>

        <p><strong>6. PROTECCIÓN DE DATOS:</strong> Conforme a la Ley N° 29733, los datos y documentos entregados serán tratados con estricta confidencialidad por Gonzalo Chocano exclusivamente para la gestión comercial y verificación legal de la operación.</p>

        <p style="margin-top: 20px;">Lima, ${todayFormatted}.</p>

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
    link.download = `Autorizacion_${exclusivityType === 'exclusiva' ? 'Exclusividad' : 'Venta'}_Gonzalo_Chocano.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const parsedPrice = parseFloat(estimatedPrice.replace(/[^0-9.]/g, ''));
    if (!ownerName.trim()) {
      setErrorMessage('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!ownerPhone.trim() || ownerPhone.trim() === '+51') {
      setErrorMessage('Por favor ingresa un número de teléfono o WhatsApp válido.');
      return;
    }
    if (!location.trim()) {
      setErrorMessage('Por favor indica el distrito y ubicación aproximada de la propiedad.');
      return;
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setErrorMessage('Por favor ingresa un precio estimado válido mayor a 0.');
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
      setErrorMessage('Por favor sube al menos una foto de tu propiedad.');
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

    const authId = `auth_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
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
      propertyType,
      location: location.trim().slice(0, 200),
      currency,
      estimatedPrice: parsedPrice,
      exclusivityType,
      notes: notes.trim().slice(0, 500),
      termsAccepted: true,
      status: 'pending' as const,
      fileCount: allFiles.length,
      fileNames: fileNamesSummary,
      createdAt: nowIso,
    };

    // 1. Persist metadata + compressed/compatible files to Firestore
    try {
      await setDoc(doc(db, 'sellAuthorizations', authId), payload);

      for (const { category, item } of allFiles) {
        const safeDataUrl = await fileToSafeDataUrl(item.file);
        const fileDocId = `f_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        await setDoc(doc(db, 'sellAuthorizations', authId, 'files', fileDocId), {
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
          handleFirestoreError(err, OperationType.WRITE, `sellAuthorizations/${authId}`);
        } catch (wrappedErr) {
          console.warn('Firestore rules error logged:', wrappedErr);
        }
      }
      // Save fallback locally so submission never fails silently
      try {
        const localKey = 'gonzalo_chocano_sell_authorizations';
        const existing = JSON.parse(localStorage.getItem(localKey) || '[]');
        localStorage.setItem(localKey, JSON.stringify([{ id: authId, ...payload }, ...existing]));
      } catch {
        // ignore storage errors
      }
    }

    // 2. Also send multipart email with attached files to gonzalochocano3243@gmail.com
    try {
      const formData = new FormData();
      formData.append(
        '_subject',
        `Nueva Autorización de Venta (${propertyType}) - ${ownerName.trim()}`
      );
      formData.append('Propietario', ownerName.trim());
      formData.append('Teléfono / WhatsApp', ownerPhone.trim());
      formData.append('Correo', ownerEmail.trim() || 'No indicado');
      formData.append('Tipo de Propiedad', propertyType);
      formData.append('Ubicación / Distrito', location.trim());
      formData.append(
        'Precio Estimado',
        `${currency === 'USD' ? 'US$' : 'S/'} ${parsedPrice.toLocaleString('en-US')}`
      );
      formData.append(
        'Modalidad',
        exclusivityType === 'exclusiva' ? 'Con Exclusividad' : 'Autorización Simple'
      );
      formData.append('Observaciones', notes.trim() || 'Ninguna');
      formData.append('Términos aceptados', 'Sí (Ley 29733 y Autorización de Venta)');

      allFiles.forEach(({ category, item }, idx) => {
        formData.append(`archivo_${idx + 1}_${category}`, item.file, item.name);
      });

      await fetch(`https://formsubmit.co/ajax/${siteData.agent.email}`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
    } catch (err) {
      console.warn('FormSubmit multipart fallback:', err);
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
    setEstimatedPrice('');
    setLocation('');
    setNotes('');
    onClose();
  };

  const whatsappSummaryUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
    `Hola Gonzalo, acabo de enviarte mi autorización para vender mi ${propertyType} en ${location.trim() || 'Lima'} (${
      currency === 'USD' ? 'US$' : 'S/'
    } ${estimatedPrice}) con modalidad ${
      exclusivityType === 'exclusiva' ? 'Con Exclusividad' : 'Simple'
    }. Código de expediente: ${submittedRefCode}. Adjunté HR/PU, Copia Literal, DNI/Carné de Extranjería, ${propertyPhotos.length} foto(s) y la Autorización firmada.`
  )}`;

  const renderHelpPanel = (category: DocCategory) => {
    if (openHelp !== category) return null;

    const helpContent: Record<
      DocCategory,
      { title: string; purpose: string; whatItIs: string; howToVerify: string[] }
    > = {
      hr_pu: {
        title: 'Guía rápida: HR y PU (Autovalúo Municipal)',
        purpose:
          'Permite comprobar que el predio está declarado en la municipalidad, conocer su área construida/terreno oficial y validar que el propietario figura como contribuyente activo.',
        whatItIs:
          'Son dos formularios emitidos cada año por tu municipalidad: la HR (Hoja Resumen) y el PU (Predio Urbano).',
        howToVerify: [
          'Verifica que correspondan al año vigente (actual).',
          'Comprueba que aparezca el nombre exacto del propietario y la dirección del inmueble.',
          'Asegúrate de que las fotos o el PDF muestren todas las hojas completas y legibles (sin bordes cortados ni borrosos).',
        ],
      },
      copia_literal: {
        title: 'Guía rápida: Copia Literal / CRI (SUNARP)',
        purpose:
          'Acredita legalmente quién es el dueño actual ante Registros Públicos y permite revisar si existen hipotecas, embargos o cargas pendientes antes de ofrecerla.',
        whatItIs:
          'El Certificado Literal de Partida Registral o CRI (Certificado Registral Inmobiliario) descargado o expedido por SUNARP.',
        howToVerify: [
          'Debe mostrar claramente el número de Partida Electrónica.',
          'Procura que tenga menos de 30 días de emisión para reflejar el estado registral actual.',
          'Incluye todas las páginas (asientos de dominio y cargas/gravámenes) con texto perfectamente nítido.',
        ],
      },
      dni_ce: {
        title: 'Guía rápida: DNI o Carné de Extranjería',
        purpose:
          'Permite validar la identidad del propietario o copropietarios frente a la Partida Registral de SUNARP y preparar con seguridad la autorización y minuta de venta.',
        whatItIs:
          'Fotografía o copia escaneada legible de ambas caras (anverso y reverso) del DNI o Carné de Extranjería vigente del titular.',
        howToVerify: [
          'Sube tanto la parte frontal como el reverso (puedes adjuntar 2 fotos o un PDF con ambas caras).',
          'Verifica que los nombres, número de documento y firma se vean claros, sin reflejos ni dedos tapando datos.',
          'Si el inmueble pertenece a una sociedad conyugal o varios copropietarios, adjunta los documentos de todos.',
        ],
      },
      autorizacion: {
        title: 'Guía rápida: Autorización / Exclusividad',
        purpose:
          'Faculta formalmente a Gonzalo Chocano, como tu asesor inmobiliario independiente, a publicar, promocionar, coordinar visitas y presentar ofertas de compra seguras sobre tu propiedad.',
        whatItIs:
          'La carta de Autorización de Venta (con o sin exclusividad) firmada por el propietario después de descargar nuestra plantilla.',
        howToVerify: [
          'Descarga el formato de abajo, complétalo con tu DNI y firma (física o firma digital válida).',
          'Si el inmueble tiene más de un propietario o sociedad conyugal, deben firmar todos los titulares.',
          'Verifica que la foto o escaneo esté completo, derecho y sin reflejos que tapen las firmas.',
        ],
      },
      fotos: {
        title: 'Guía rápida: Fotos de la Propiedad',
        purpose:
          'Permiten evaluar el estado actual del inmueble, estimar mejor su valor comercial y preparar material visual atractivo para atraer compradores reales.',
        whatItIs:
          'Fotografías actuales de los principales ambientes de tu inmueble (fachada, sala/comedor, cocina, dormitorios, baños, terraza o áreas comunes).',
        howToVerify: [
          'Tómalas de día con buena iluminación natural y cortinas abiertas.',
          'Procura que los espacios se vean ordenados, despejados y en formato horizontal.',
          'Evita capturas de pantalla borrosas o imágenes con marcas de agua de otros portales.',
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
        aria-label="Autorización para vender propiedad"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[var(--arena-borde)] flex items-center justify-between bg-[var(--arena-clara)] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0 border border-[var(--arena-borde)]">
              <Tag className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[var(--azul)] leading-tight truncate">
                Autorización para Vender tu Propiedad
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Envía tus datos, HR/PU, Copia Literal, DNI/C.E. y carta firmada directamente a Gonzalo Chocano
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
                <span className="inline-block px-3 py-1 rounded-full bg-[var(--azul-claro)] text-[var(--azul)] text-xs font-bold mb-2">
                  Expediente N° {submittedRefCode}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--azul)]">
                  ¡Autorización y documentos enviados con éxito!
                </h3>
                <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto mt-2 leading-relaxed">
                  Gonzalo Chocano ha recibido los datos de tu <strong>{propertyType}</strong> en{' '}
                  <strong>{location}</strong> junto con tu HR/PU, Copia Literal, DNI/Carné de Extranjería y Autorización firmada para iniciar la evaluación y publicación.
                </p>
              </div>

              <div className="max-w-md mx-auto p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Modalidad elegida:</span>
                  <strong className="text-slate-900">
                    {exclusivityType === 'exclusiva' ? 'Con Exclusividad' : 'Autorización Simple'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Precio estimado:</span>
                  <strong className="text-[var(--azul)]">
                    {currency === 'USD' ? 'US$' : 'S/'} {Number(estimatedPrice).toLocaleString('en-US')}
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
                      summary: `Clic en WhatsApp tras Autorización de Venta (${submittedRefCode})`,
                      section: 'Servicios · Autorización de Venta',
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

              {/* 1. Pequeño Formulario: Tipo de propiedad, Precio y Contacto */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                  1. Datos de la Propiedad y Propietario
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo de propiedad *
                    </label>
                    <select
                      value={propertyType}
                      onChange={(e) =>
                        setPropertyType(
                          e.target.value as
                            | 'Departamento'
                            | 'Casa'
                            | 'Terreno'
                            | 'Local comercial'
                            | 'Oficina'
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden cursor-pointer"
                    >
                      <option value="Departamento">Departamento</option>
                      <option value="Casa">Casa</option>
                      <option value="Terreno">Terreno</option>
                      <option value="Local comercial">Local comercial</option>
                      <option value="Oficina">Oficina</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Precio de venta estimado *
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
                      placeholder={`Ej. ${currency === 'USD' ? '250000' : '850000'}`}
                      value={estimatedPrice}
                      onChange={(e) => setEstimatedPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Distrito y dirección o referencia *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Ej. Av. Benavides cdra. 18, Miraflores"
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

              {/* 2. Tres Apartados de Documentación (HR/PU, Copia Literal y DNI/Carné de Extranjería) */}
              <div className="space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                  2. Documentos Legales y de Identidad (3 Apartados Requeridos)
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

              {/* 3. Apartado de Fotos de la Propiedad */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                      3. Fotos de la Propiedad *
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Sube fotos actuales de la fachada, sala, cocina, dormitorios, baños o terraza.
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
                    Subir fotos del inmueble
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

              {/* 4. Apartado de Autorización / Exclusividad (Descargar y Subir) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--azul-claro)] border border-[var(--arena-borde)] space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--azul)]">
                      4. Autorización de Venta / Exclusividad *
                    </h3>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Descarga el documento, fírmalo y vuelve a subirlo en este apartado.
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

                {/* Modalidad */}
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
                      Máxima inversión en difusión, portales inmobiliarios y seguimiento dedicado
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
                      Gestión de venta sin exclusividad
                    </span>
                  </button>
                </div>

                {/* Paso 1: Descargar & Paso 2: Subir */}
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
                        Formato editable con tus datos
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
                    Observaciones adicionales (opcional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    placeholder="Horario preferido para visitas, hipoteca vigente, estado de ocupación, etc."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--arena-borde)] bg-white focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/15 text-base sm:text-sm text-slate-900 outline-hidden resize-none"
                  />
                </div>
              </div>

              {/* 5. Términos y Condiciones al Final */}
              <div className="p-4 rounded-2xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--azul)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--oro)]" />
                    <span>5. Términos y Condiciones de Autorización y Privacidad</span>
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
                      <strong>1. Alcance de la Autorización:</strong> El envío de este formulario y sus archivos adjuntos autoriza a Gonzalo Chocano (Asesor Inmobiliario independiente) a revisar preliminarmente la documentación legal/municipal del inmueble y coordinar su promoción y comercialización según la modalidad seleccionada.
                    </p>
                    <p>
                      <strong>2. Veracidad Documental:</strong> El propietario declara que la HR, PU, Copia Literal, fotografías y carta de autorización adjuntas son auténticas y corresponden al inmueble que autoriza comercializar.
                    </p>
                    <p>
                      <strong>3. Confidencialidad y Protección de Datos (Ley N° 29733):</strong> Todos los documentos registrales, municipales y datos personales son tratados por Gonzalo Chocano con estricta confidencialidad y se utilizan únicamente para la verificación jurídica, análisis comparativo de mercado y gestión de venta con compradores calificados.
                    </p>
                    <p>
                      <strong>4. Honorarios por Éxito:</strong> No se realiza ningún cobro por evaluación documental previa; la comisión de corretaje pactada solo aplica al concretarse satisfactoriamente la venta del inmueble.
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
                    de autorización de venta y el tratamiento confidencial de mis documentos y fotos por Gonzalo Chocano (HR, PU, Copia Literal, DNI/Carné de Extranjería, Fotos y Autorización). *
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
                    <span>Enviando expediente y archivos...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Enviar Autorización y Documentos</span>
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
