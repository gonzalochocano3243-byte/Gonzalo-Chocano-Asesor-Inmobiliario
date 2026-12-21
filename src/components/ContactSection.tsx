import React, { useState } from 'react';
import { Mail, Instagram, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

export const ContactSection: React.FC = () => {
  const { logActivity } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    consultationType: 'Comprar una propiedad',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.name.trim() || !formData.phone.trim()) {
      setErrorMessage('Por favor ingresa tu nombre y número de teléfono.');
      return;
    }

    setIsSubmitting(true);

    // Prepare WhatsApp message
    const waText = `Hola Gonzalo, te contacto desde tu página web.\n\n*Nombre:* ${formData.name}\n*Teléfono:* ${formData.phone}\n*Correo:* ${formData.email || 'No indicado'}\n*Tipo de consulta:* ${formData.consultationType}\n*Mensaje:* ${formData.message || 'Deseo recibir asesoría.'}`;
    const waUrl = `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(waText)}`;

    // Try sending via FormSubmit AJAX to gonzalochocano3243@gmail.com
    try {
      await fetch(`https://formsubmit.co/ajax/${siteData.agent.email}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: `Nueva consulta de contacto - ${formData.name}`,
          Nombre: formData.name,
          Teléfono: formData.phone,
          Correo: formData.email || 'No indicado',
          'Tipo de consulta': formData.consultationType,
          Mensaje: formData.message || 'Sin mensaje adicional',
        }),
      });
    } catch (err) {
      console.warn('FormSubmit no pudo enviar por red, abriendo WhatsApp directamente:', err);
    }

    logActivity({
      eventType: 'whatsapp_click',
      summary: `Envió formulario de contacto hacia WhatsApp (${formData.consultationType})`,
      section: 'Contacto · Formulario',
    });

    // Open WhatsApp
    window.open(waUrl, '_blank');

    setIsSubmitting(false);
    setSubmitted(true);
  };

  return (
    <section id="contacto" className="py-14 sm:py-20 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Column: Direct Contact Info */}
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
              Contacto Directo
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
              Hablemos hoy sobre tu próxima operación
            </h2>
            <div className="w-12 h-0.5 bg-[var(--oro)] mt-3.5 mb-4 rounded-full" aria-hidden="true" />
            <p className="text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed mb-7 sm:mb-8">
              Estoy a tu disposición para asesorarte en la compra, venta o alquiler de tu inmueble en Lima y cualquier región del Perú.
            </p>

            {/* Direct Cards */}
            <div className="space-y-4 mb-8">
              {/* WhatsApp Item */}
              <a
                href={`https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
                  'Hola Gonzalo, deseo contactarte para una asesoría inmobiliaria.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logActivity({
                    eventType: 'whatsapp_click',
                    summary: 'Clic en tarjeta WhatsApp directo',
                    section: 'Contacto · Tarjeta directa',
                  })
                }
                className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-[var(--arena-borde)] shadow-2xs hover:border-[var(--terracota)] hover:shadow-md transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-[var(--terracota-suave)] text-[var(--terracota)] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <p className="text-xs text-[var(--texto-secundario)] font-medium">WhatsApp directo</p>
                  <p className="text-base font-bold text-[var(--azul)] group-hover:text-[var(--terracota)] transition-colors">
                    WhatsApp
                  </p>
                </div>
              </a>

              {/* Email Item */}
              <a
                href={`mailto:${siteData.agent.email}`}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-[var(--arena-borde)] shadow-2xs hover:border-[var(--azul)] hover:shadow-md transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-[var(--azul-claro)] text-[var(--azul)] flex items-center justify-center shrink-0">
                  <Mail className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <p className="text-xs text-[var(--texto-secundario)] font-medium">Correo electrónico</p>
                  <p className="text-base font-bold text-[var(--azul)] group-hover:text-[var(--terracota)] transition-colors break-all">
                    {siteData.agent.email}
                  </p>
                </div>
              </a>

              {/* Instagram Item */}
              <a
                href={siteData.agent.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-[var(--arena-borde)] shadow-2xs hover:border-[var(--morado)] hover:shadow-md transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-[var(--morado-suave)] text-[var(--morado)] flex items-center justify-center shrink-0">
                  <Instagram className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <p className="text-xs text-[var(--texto-secundario)] font-medium">Instagram oficial</p>
                  <p className="text-base font-bold text-[var(--azul)] group-hover:text-[var(--morado)] transition-colors">
                    {siteData.agent.instagram}
                  </p>
                </div>
              </a>
            </div>

            {/* Personal Brand Notice */}
            <div className="p-4 rounded-2xl bg-[var(--rojo)] text-white border border-[var(--rojo-hover)] flex items-center gap-3 shadow-xs">
              <div className="w-2.5 h-2.5 rounded-full bg-white shrink-0" />
              <p className="text-xs font-semibold text-white">
                Gonzalo Chocano · <strong className="font-extrabold text-white">Asesor Inmobiliario</strong> · Lima, Perú
              </p>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[var(--arena-borde)] shadow-md p-5 sm:p-8 lg:p-10">
            {submitted ? (
              <div className="text-center py-12 animate-in fade-in duration-300">
                <div className="w-16 h-16 rounded-full bg-[var(--verde-suave)] text-[var(--verde)] flex items-center justify-center mx-auto mb-4 border border-[var(--verde)]/30">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-2xl font-bold text-[var(--azul)] mb-2">¡Mensaje Enviado con Éxito!</h3>
                <p className="text-[var(--texto-secundario)] text-sm max-w-md mx-auto mb-6">
                  He recibido tus datos y me pondré en contacto contigo a la brevedad. Además se abrió WhatsApp para que continuemos la conversación de inmediato.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      name: '',
                      phone: '',
                      email: '',
                      consultationType: 'Comprar una propiedad',
                      message: '',
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[var(--arena-clara)] border border-[var(--arena-borde)] hover:bg-[var(--arena-suave)] text-[var(--azul)] text-xs font-bold transition-colors cursor-pointer"
                >
                  Enviar otra consulta
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-xl font-bold text-[var(--azul)] mb-4">
                  Envíame un mensaje
                </h3>

                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-[var(--terracota-suave)] border border-[var(--terracota)]/30 text-[var(--terracota)] text-xs font-medium">
                    {errorMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Nombre */}
                  <div>
                    <label className="block text-xs font-bold text-[var(--azul)] uppercase tracking-wider mb-1.5">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="Ej. Juan Pérez"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/20 outline-hidden text-base sm:text-sm text-[var(--texto-oscuro)] transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* Teléfono / WhatsApp */}
                  <div>
                    <label className="block text-xs font-bold text-[var(--azul)] uppercase tracking-wider mb-1.5">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      placeholder="+51 987 654 321"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/20 outline-hidden text-base sm:text-sm text-[var(--texto-oscuro)] transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Correo */}
                  <div>
                    <label className="block text-xs font-bold text-[var(--azul)] uppercase tracking-wider mb-1.5">
                      Correo electrónico (opcional)
                    </label>
                    <input
                      type="email"
                      name="email"
                      placeholder="ejemplo@correo.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/20 outline-hidden text-base sm:text-sm text-[var(--texto-oscuro)] transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* Tipo de consulta */}
                  <div>
                    <label className="block text-xs font-bold text-[var(--azul)] uppercase tracking-wider mb-1.5">
                      Tipo de consulta *
                    </label>
                    <select
                      name="consultationType"
                      value={formData.consultationType}
                      onChange={handleChange}
                      className="w-full px-4 py-3 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/20 outline-hidden text-base sm:text-sm text-[var(--texto-oscuro)] bg-white transition-all cursor-pointer"
                    >
                      <option value="Comprar una propiedad">Comprar una propiedad</option>
                      <option value="Vender mi propiedad">Vender mi propiedad</option>
                      <option value="Alquilar una propiedad">Alquilar una propiedad</option>
                      <option value="Tasación de mi inmueble">Tasación de mi inmueble</option>
                      <option value="Asesoría legal / Notarial">Asesoría legal / Notarial</option>
                      <option value="Crédito Hipotecario">Crédito Hipotecario</option>
                      <option value="Otra consulta">Otra consulta</option>
                    </select>
                  </div>
                </div>

                {/* Mensaje */}
                <div>
                  <label className="block text-xs font-bold text-[var(--azul)] uppercase tracking-wider mb-1.5">
                    ¿En qué puedo ayudarte?
                  </label>
                  <textarea
                    name="message"
                    rows={4}
                    placeholder="Cuéntame sobre el tipo de inmueble, zona de interés o características que buscas..."
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-[var(--arena-borde)] focus:border-[var(--azul)] focus:ring-2 focus:ring-[var(--azul)]/20 outline-hidden text-base sm:text-sm text-[var(--texto-oscuro)] transition-all placeholder:text-slate-400 resize-none"
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-semibold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Enviando mensaje...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Enviar consulta y abrir WhatsApp</span>
                    </>
                  )}
                </button>

                <p className="text-[11px] text-[var(--texto-secundario)] text-center">
                  Al enviar, recibiré tu consulta a mi correo y se abrirá WhatsApp con el mensaje listo.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
