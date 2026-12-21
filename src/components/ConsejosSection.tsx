import React, { useState } from 'react';
import { X, ArrowRight, Clock } from 'lucide-react';
import { siteData, Article } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

export const ConsejosSection: React.FC = () => {
  const { logActivity } = useAuth();
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  const handleOpenArticle = (article: Article) => {
    setSelectedArticle(article);
    logActivity({
      eventType: 'article_read',
      summary: `Abrió artículo de Consejos: "${article.title}"`,
      section: `Consejos · ${article.category}`,
    });
  };

  return (
    <section id="consejos" className="py-14 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
            Guías y Consejos Inmobiliarios
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
            Consejos para tomar decisiones informadas
          </h2>
          <p className="mt-3 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed">
            Artículos breves y prácticos con recomendaciones legales y comerciales para comprar o vender con éxito en Perú.
          </p>
          <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-4 rounded-full" aria-hidden="true" />
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {siteData.articles.map((article) => (
            <article
              key={article.id}
              role="button"
              tabIndex={0}
              onClick={() => handleOpenArticle(article)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenArticle(article);
                }
              }}
              className="group bg-white rounded-2xl border border-[var(--arena-borde)] overflow-hidden shadow-2xs hover:shadow-xl hover:border-[var(--oro)]/70 transition-all duration-300 flex flex-col cursor-pointer hover:-translate-y-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--azul)]"
            >
              <div className="relative aspect-[16/10] bg-[var(--arena-suave)] overflow-hidden">
                <img
                  src={article.image}
                  alt={article.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3">
                  <span
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md text-white backdrop-blur-xs shadow-xs ${
                      article.category.toLowerCase().includes('venta')
                        ? 'bg-[var(--terracota)]/90'
                        : article.category.toLowerCase().includes('mercado')
                        ? 'bg-[var(--verde)]/90'
                        : 'bg-[var(--azul)]/90'
                    }`}
                  >
                    {article.category}
                  </span>
                </div>
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[var(--texto-secundario)] mb-2">
                    <Clock className="w-3.5 h-3.5 text-[var(--oro)]" />
                    <span>{article.readTime}</span>
                  </div>

                  <h3 className="text-lg font-bold text-[var(--azul)] group-hover:text-[var(--terracota)] transition-colors mb-2.5 sm:mb-3 leading-snug">
                    {article.title}
                  </h3>

                  <p className="text-[var(--texto-secundario)] text-sm leading-relaxed mb-5 sm:mb-6 line-clamp-3">
                    {article.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--arena-borde)]/60 flex items-center justify-between text-[var(--terracota)] font-semibold text-xs sm:text-sm">
                  <span>Leer artículo completo</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto overscroll-contain shadow-2xl border border-[var(--arena-borde)] relative"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={selectedArticle.title}
          >
            {/* Header image banner */}
            <div className="relative h-44 sm:h-64 w-full bg-[var(--arena-suave)]">
              <img
                src={selectedArticle.image}
                alt={selectedArticle.title}
                decoding="async"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors cursor-pointer"
                aria-label="Cerrar artículo"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--terracota)] mb-2 uppercase tracking-wider">
                <span>{selectedArticle.category}</span>
                <span>·</span>
                <span>{selectedArticle.readTime}</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-[var(--azul)] mb-5 sm:mb-6 leading-tight">
                {selectedArticle.title}
              </h3>

              <div className="space-y-4 text-[var(--texto-oscuro)] text-sm sm:text-base leading-relaxed">
                {selectedArticle.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {/* Call to action inside article */}
              <div className="mt-8 pt-6 border-t border-[var(--arena-borde)] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[var(--texto-secundario)] text-center sm:text-left">
                  ¿Tienes dudas específicas sobre tu propiedad?
                </p>
                <a
                  href={`https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(
                    `Hola Gonzalo, leí tu artículo "${selectedArticle.title}" y tengo una consulta inmobiliaria.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logActivity({
                      eventType: 'whatsapp_click',
                      summary: `Clic en WhatsApp desde artículo "${selectedArticle.title}"`,
                      section: 'Consejos · Artículo',
                    })
                  }
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full text-white bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-xs font-bold transition-colors whitespace-nowrap shadow-xs"
                >
                  Consultar con Gonzalo por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
