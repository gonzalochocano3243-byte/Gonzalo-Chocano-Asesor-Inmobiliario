import React, { useState, useMemo, useRef } from 'react';
import { Calculator, MessageCircle, AlertCircle } from 'lucide-react';
import { siteData } from '../data/siteData';
import { useAuth } from '../context/AuthContext';

export const MortgageCalculator: React.FC = () => {
  const { logActivity } = useAuth();
  const [currency, setCurrency] = useState<'US$' | 'S/'>('US$');
  const [propertyPrice, setPropertyPrice] = useState<number>(180000);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
  const [years, setYears] = useState<number>(20);
  const [annualRate, setAnnualRate] = useState<number>(8.5);
  const lastLoggedRef = useRef<number>(0);

  const downPaymentAmount = useMemo(() => {
    return Math.round((propertyPrice * downPaymentPercent) / 100);
  }, [propertyPrice, downPaymentPercent]);

  const loanAmount = useMemo(() => {
    return Math.max(0, propertyPrice - downPaymentAmount);
  }, [propertyPrice, downPaymentAmount]);

  // French amortization calculation (standard banking practice in Peru)
  const { monthlyPayment, totalPayment, totalInterest } = useMemo(() => {
    const principal = loanAmount;
    const months = years * 12;
    if (principal <= 0 || months <= 0) {
      return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0 };
    }

    // Effective monthly rate TEM = (1 + TEA)^(1/12) - 1
    const teaDecimal = annualRate / 100;
    const monthlyRate = Math.pow(1 + teaDecimal, 1 / 12) - 1;

    if (monthlyRate === 0) {
      const payment = principal / months;
      return { monthlyPayment: payment, totalPayment: principal, totalInterest: 0 };
    }

    const factor = Math.pow(1 + monthlyRate, months);
    const payment = principal * ((monthlyRate * factor) / (factor - 1));
    const total = payment * months;
    const interest = total - principal;

    return {
      monthlyPayment: Math.round(payment),
      totalPayment: Math.round(total),
      totalInterest: Math.round(interest),
    };
  }, [loanAmount, years, annualRate]);

  const formatCurrency = (val: number) => {
    return `${currency} ${val.toLocaleString('es-PE')}`;
  };

  const trackCalculation = (nextCurrency = currency) => {
    const now = Date.now();
    if (now - lastLoggedRef.current < 8000) return;
    lastLoggedRef.current = now;
    logActivity({
      eventType: 'mortgage_calc',
      summary: `Simuló crédito hipotecario: ${nextCurrency} ${propertyPrice.toLocaleString('es-PE')} (${downPaymentPercent}% inicial, ${years} años, ${annualRate.toFixed(1)}% TEA)`,
      section: 'Calculadora hipotecaria',
      budgetRange: `${nextCurrency} ${propertyPrice.toLocaleString('es-PE')}`,
    });
  };

  const getWhatsAppFinancingUrl = () => {
    const text = `Hola Gonzalo, calculé una cuota estimada para un inmueble de ${formatCurrency(
      propertyPrice
    )} con ${downPaymentPercent}% de cuota inicial (${formatCurrency(
      downPaymentAmount
    )}) a ${years} años y TEA de ${annualRate}%. La cuota mensual estimada es ${formatCurrency(
      monthlyPayment
    )}. Me gustaría recibir orientación y precalificación para mi financiamiento.`;
    return `https://wa.me/${siteData.agent.whatsappNumber}?text=${encodeURIComponent(text)}`;
  };

  return (
    <section id="calculadora" className="py-14 sm:py-20 bg-[var(--arena-clara)] border-t border-[var(--arena-borde)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--terracota)] mb-2 block">
            Herramienta Financiera
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[var(--azul)] tracking-tight">
            Calculadora de Cuota Hipotecaria
          </h2>
          <p className="mt-3 text-[var(--texto-secundario)] text-sm sm:text-base leading-relaxed">
            Estima la cuota mensual para la compra de tu propiedad utilizando el sistema de amortización francesa.
          </p>
          <div className="w-12 h-0.5 bg-[var(--oro)] mx-auto mt-4 rounded-full" aria-hidden="true" />
        </div>

        <div className="max-w-5xl mx-auto bg-white rounded-3xl border border-[var(--arena-borde)] shadow-md p-5 sm:p-8 lg:p-10">
          {/* Currency Selector */}
          <div className="flex items-center justify-between pb-5 sm:pb-6 mb-6 border-b border-[var(--arena-borde)]/70 flex-wrap gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--oro-suave)] border border-[var(--oro)]/25 flex items-center justify-center text-[var(--oro)] shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <span className="text-sm font-bold text-[var(--azul)]">Parámetros de Simulación</span>
            </div>

            <div className="w-full sm:w-auto flex items-center gap-1.5 p-1 bg-[var(--arena-clara)] border border-[var(--arena-borde)] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setCurrency('US$');
                  trackCalculation('US$');
                }}
                className={`flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  currency === 'US$'
                    ? 'bg-[var(--azul)] text-white shadow-xs'
                    : 'text-[var(--texto-oscuro)] hover:text-[var(--azul)]'
                }`}
              >
                Dólares (US$)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrency('S/');
                  trackCalculation('S/');
                }}
                className={`flex-1 sm:flex-initial min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  currency === 'S/'
                    ? 'bg-[var(--azul)] text-white shadow-xs'
                    : 'text-[var(--texto-oscuro)] hover:text-[var(--azul)]'
                }`}
              >
                Soles (S/)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
            {/* Input Controls */}
            <div className="lg:col-span-7 space-y-6">
              {/* Valor del Inmueble */}
              <div>
                <div className="flex justify-between items-center gap-2 text-xs font-semibold text-[var(--texto-oscuro)] mb-2">
                  <label htmlFor="price">Valor del Inmueble</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPropertyPrice((p) => Math.max(30000, p - 5000));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-[var(--arena-clara)] hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Reducir valor del inmueble"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-[var(--azul)] tabular-nums min-w-[92px] text-center">
                      {formatCurrency(propertyPrice)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPropertyPrice((p) => Math.min(1000000, p + 5000));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-[var(--arena-clara)] hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Aumentar valor del inmueble"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  id="price"
                  type="range"
                  min="30000"
                  max="1000000"
                  step="5000"
                  value={propertyPrice}
                  onChange={(e) => setPropertyPrice(Number(e.target.value))}
                  onMouseUp={() => trackCalculation()}
                  onTouchEnd={() => trackCalculation()}
                  className="brand-range-slider w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>{formatCurrency(30000)}</span>
                  <span>{formatCurrency(1000000)}</span>
                </div>
              </div>

              {/* Cuota Inicial */}
              <div>
                <div className="flex justify-between items-center gap-2 text-xs font-semibold text-[var(--texto-oscuro)] mb-2">
                  <label htmlFor="downPayment">
                    Cuota Inicial ({downPaymentPercent}%)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDownPaymentPercent((p) => Math.max(10, p - 5));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Reducir cuota inicial"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-[var(--azul)] tabular-nums min-w-[92px] text-center">
                      {formatCurrency(downPaymentAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDownPaymentPercent((p) => Math.min(60, p + 5));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Aumentar cuota inicial"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  id="downPayment"
                  type="range"
                  min="10"
                  max="60"
                  step="5"
                  value={downPaymentPercent}
                  onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                  onMouseUp={() => trackCalculation()}
                  onTouchEnd={() => trackCalculation()}
                  className="brand-range-slider w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>10% (mínimo bancario)</span>
                  <span>60%</span>
                </div>
              </div>

              {/* Plazo en Años */}
              <div>
                <div className="flex justify-between items-center gap-2 text-xs font-semibold text-[var(--texto-oscuro)] mb-2">
                  <label htmlFor="years">Plazo de Pago</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setYears((y) => Math.max(5, y - 1));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Reducir plazo en años"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-[var(--azul)] tabular-nums min-w-[110px] text-center">
                      {years} años ({years * 12}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setYears((y) => Math.min(30, y + 1));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Aumentar plazo en años"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  id="years"
                  type="range"
                  min="5"
                  max="30"
                  step="1"
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  onMouseUp={() => trackCalculation()}
                  onTouchEnd={() => trackCalculation()}
                  className="brand-range-slider w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>5 años</span>
                  <span>30 años</span>
                </div>
              </div>

              {/* Tasa TEA */}
              <div>
                <div className="flex justify-between items-center gap-2 text-xs font-semibold text-[var(--texto-oscuro)] mb-2">
                  <label htmlFor="rate">Tasa Anual Efectiva (TEA)</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAnnualRate((r) => Math.max(6.0, Number((r - 0.1).toFixed(1))));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Reducir tasa TEA"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold text-[var(--azul)] tabular-nums min-w-[60px] text-center">
                      {annualRate.toFixed(1)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAnnualRate((r) => Math.min(15.0, Number((r + 0.1).toFixed(1))));
                        trackCalculation();
                      }}
                      className="w-7 h-7 rounded-lg border border-[var(--arena-borde)] bg-white hover:bg-[var(--arena-suave)] text-[var(--azul)] font-bold flex items-center justify-center cursor-pointer active:scale-95"
                      aria-label="Aumentar tasa TEA"
                    >
                      +
                    </button>
                  </div>
                </div>
                <input
                  id="rate"
                  type="range"
                  min="6.0"
                  max="15.0"
                  step="0.1"
                  value={annualRate}
                  onChange={(e) => setAnnualRate(Number(e.target.value))}
                  onMouseUp={() => trackCalculation()}
                  onTouchEnd={() => trackCalculation()}
                  className="brand-range-slider w-full cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 tabular-nums">
                  <span>6.0% (preferente)</span>
                  <span>15.0%</span>
                </div>
              </div>
            </div>

            {/* Results Card */}
            <div className="lg:col-span-5 bg-[var(--azul)] rounded-2xl p-5 sm:p-7 text-white shadow-xl border border-[var(--oro)]/30 flex flex-col justify-between">
              <div>
                <span className="text-[var(--arena)] text-xs font-bold uppercase tracking-wider block mb-1">
                  Cuota Mensual Estimada
                </span>
                <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-4 tabular-nums">
                  {formatCurrency(monthlyPayment)}
                  <span className="text-xs font-normal text-[var(--arena)] inline ml-2">/ mes</span>
                </div>

                <div className="space-y-2.5 py-4 border-t border-white/20 text-xs text-white tabular-nums">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--arena)]">Monto financiado:</span>
                    <strong className="text-white font-semibold">{formatCurrency(loanAmount)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--arena)]">Intereses estimados:</span>
                    <strong className="text-white font-semibold">{formatCurrency(totalInterest)}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--arena)]">Total a pagar:</span>
                    <strong className="text-white font-semibold">{formatCurrency(totalPayment)}</strong>
                  </div>
                </div>
              </div>

              <div className="mt-5 sm:mt-6 pt-4 border-t border-white/20">
                <a
                  href={getWhatsAppFinancingUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    logActivity({
                      eventType: 'whatsapp_click',
                      summary: `Clic en WhatsApp desde Calculadora Hipotecaria (${formatCurrency(propertyPrice)})`,
                      section: 'Calculadora hipotecaria',
                      budgetRange: formatCurrency(propertyPrice),
                    })
                  }
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--rojo)] hover:bg-[var(--rojo-hover)] text-white font-semibold text-xs sm:text-sm shadow-md transition-all active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4 fill-white/20 shrink-0" />
                  <span>Consultar financiamiento por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Legal Notice */}
          <div className="mt-7 sm:mt-8 pt-6 border-t border-[var(--arena-borde)]/70 flex items-start gap-2.5 text-xs text-[var(--texto-secundario)]">
            <AlertCircle className="w-4 h-4 text-[var(--oro)] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Aviso legal:</strong> Cálculo referencial, no constituye una oferta de crédito. La tasa, seguros de desgravamen, seguros del inmueble y condiciones finales dependerán de la evaluación crediticia de la entidad financiera elegida.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
