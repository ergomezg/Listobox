"use client";

import React, { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import {
  Bank,
  Buildings,
  CalendarCheck,
  Check,
  CheckCircle,
  CreditCard,
  DeviceMobile,
  HourglassMedium,
  Leaf,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Tag,
  Timer,
  Truck,
  WarningCircle,
} from "@phosphor-icons/react";
import { formatCOP, LocalPaymentMethodId } from "@/types/listobox";
import { useListoBox } from "@/context/ListoBoxContext";
import { HERO_IMAGES } from "@/mocks/listoboxData";
import { SelectableCard } from "@/components/ui/SelectableCard";
import { StickyDock } from "@/components/ui/StickyBoxDock";
import {
  MOTION_DURATION,
  MOTION_EASE,
  REDUCED_TRANSITION,
  useListoMotionReduced,
} from "@/lib/motion";

export function CheckoutScreen() {
  const reduced = useListoMotionReduced();
  const {
    state,
    totalPortions,
    baseSubtotalCOP,
    swapsExtraCOP,
    discountCOP,
    discountedTotalCOP,
    updateCheckoutForm,
    submitCheckoutOrder,
  } = useListoBox();

  const { checkoutForm } = state;
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const isAddressValid = (checkoutForm.addressLine1 || "").trim().length >= 5;
  const currentContactPhone =
    checkoutForm.contactPhone ?? state.userPhone ?? "";
  const cleanContactPhone = currentContactPhone.replace(/\D/g, "");
  const isContactPhoneValid = /^3\d{9}$/.test(cleanContactPhone);

  const cleanWalletPhone = (checkoutForm.walletPhone || "").replace(/\D/g, "");
  const isWalletPhoneValid =
    checkoutForm.paymentMethod !== "nequi" &&
    checkoutForm.paymentMethod !== "daviplata"
      ? true
      : /^3\d{9}$/.test(cleanWalletPhone);

  const isFormValid =
    isAddressValid && isContactPhoneValid && isWalletPhoneValid;

  const handleContinue = () => {
    if (!isFormValid) {
      setHasAttemptedSubmit(true);
      return;
    }
    submitCheckoutOrder();
  };

  const paymentMethods: {
    id: LocalPaymentMethodId;
    label: string;
    badge: string;
  }[] = [
    { id: "tarjeta", label: "Tarjeta", badge: "VISA/MC" },
    { id: "pse", label: "PSE", badge: "Bancos" },
    { id: "nequi", label: "Nequi", badge: "1-Tap" },
    { id: "daviplata", label: "Daviplata", badge: "Local" },
  ];

  return (
    <div>
      <div className="px-16 pt-16 pb-120">
      {/* 1. Top Hero Image */}
      <div className="relative h-160 w-full rounded-2xl overflow-hidden bg-warm-sand">
        <Image
          src={HERO_IMAGES.spicesBoard}
          alt="Ingredientes listos para tu primera caja ListoBox"
          fill
          sizes="(max-width: 448px) 100vw, 448px"
          className="object-cover"
        />
      </div>

      {/* Headline */}
      <h1 className="mt-20 text-heading-mobile font-extrabold text-deep-forest">
        Tu primera caja ListoBox está lista.
      </h1>

      {/* 2. Visual Box Summary Card */}
      <div className="mt-16 bg-surface-card rounded-2xl p-16">
        <div className="relative h-160 w-full rounded-xl overflow-hidden bg-warm-sand">
          <Image
            src={HERO_IMAGES.boxOpenKitchen}
            alt="Caja Semanal ListoBox en cocina"
            fill
            sizes="(max-width: 448px) 100vw, 448px"
            className="object-cover"
          />
          <span className="absolute bottom-10 left-10 inline-flex items-center gap-6 px-12 py-4 rounded-full bg-deep-forest text-surface-white text-caption font-bold">
            <CheckCircle
              weight="regular"
              size={14}
              className="text-lime-glow"
            />
            <span>Caja Lista · Edición Semanal</span>
          </span>
        </div>

        <div className="mt-14 flex flex-col gap-12">
          <div className="flex items-center gap-12">
            <div className="w-32 h-32 rounded-full bg-sage-mist text-deep-forest flex items-center justify-center shrink-0">
              <Leaf weight="regular" size={16} />
            </div>
            <span className="text-body-sm font-medium text-deep-forest">
              Ingredientes 100% frescos de fincas locales
            </span>
          </div>

          <div className="flex items-center gap-12">
            <div className="w-32 h-32 rounded-full bg-sage-mist text-deep-forest flex items-center justify-center shrink-0">
              <HourglassMedium weight="regular" size={16} />
            </div>
            <span className="text-body-sm font-medium text-deep-forest">
              Porciones exactas (cero desperdicio en casa)
            </span>
          </div>

          <div className="flex items-center gap-12">
            <div className="w-32 h-32 rounded-full bg-sage-mist text-deep-forest flex items-center justify-center shrink-0">
              <Timer weight="regular" size={16} />
            </div>
            <span className="text-body-sm font-medium text-deep-forest">
              Recetas guiadas paso a paso en menos de 30 min
            </span>
          </div>
        </div>
      </div>

      {/* 3. ¿Dónde y cuándo entregamos? */}
      <section className="mt-24">
        <div className="flex items-center justify-between gap-8">
          <div className="flex items-center gap-8 text-deep-forest">
            <Truck weight="regular" size={22} className="shrink-0" />
            <h2 className="text-subheading font-bold">
              ¿Dónde y cuándo entregamos?
            </h2>
          </div>
          <span className="text-caption text-slate-gray">Paso 1 de 2</span>
        </div>

        <div className="mt-14 flex flex-col gap-12">
          {/* Dirección Principal */}
          <div>
            <label
              htmlFor="checkout-address-1"
              className="block text-body-sm font-bold text-deep-forest mb-6"
            >
              Dirección principal
            </label>
            <div
              className={`flex items-center gap-10 px-14 rounded-lg min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2 ${
                (touchedFields.address || hasAttemptedSubmit) && !isAddressValid
                  ? "border border-danger-red bg-danger-light/20"
                  : "border border-deep-forest bg-cream-canvas"
              }`}
            >
              <MapPin
                weight="regular"
                size={18}
                className={
                  (touchedFields.address || hasAttemptedSubmit) &&
                  !isAddressValid
                    ? "text-danger-red shrink-0"
                    : "text-deep-forest shrink-0"
                }
              />
              <input
                id="checkout-address-1"
                type="text"
                value={checkoutForm.addressLine1}
                onBlur={() =>
                  setTouchedFields((prev) => ({ ...prev, address: true }))
                }
                onChange={(e) =>
                  updateCheckoutForm({ addressLine1: e.target.value })
                }
                placeholder="Ej. Cra. 7 # 115 - 32"
                className="w-full min-h-11 min-w-11 bg-transparent text-body text-deep-forest focus:outline-none"
              />
              {isAddressValid && (
                <CheckCircle
                  weight="regular"
                  size={18}
                  className="text-olive-accent shrink-0"
                />
              )}
            </div>
            {(touchedFields.address || hasAttemptedSubmit) &&
              !isAddressValid && (
                <div className="mt-4 flex items-center gap-6 text-caption text-danger-dark font-medium">
                  <WarningCircle
                    weight="fill"
                    size={14}
                    className="text-danger-red shrink-0"
                  />
                  <span>
                    Ingresa una dirección completa (mínimo 5 caracteres).
                  </span>
                </div>
              )}
          </div>

          {/* Apto / Torre / Indicaciones */}
          <div>
            <label
              htmlFor="checkout-address-2"
              className="block text-body-sm font-bold text-deep-forest mb-6"
            >
              Apto / Torre / Indicaciones{" "}
              <span className="text-caption text-slate-gray font-normal">
                (Opcional)
              </span>
            </label>
            <div className="flex items-center gap-10 px-14 rounded-lg border border-deep-forest bg-cream-canvas min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2">
              <Buildings
                weight="regular"
                size={18}
                className="text-deep-forest shrink-0"
              />
              <input
                id="checkout-address-2"
                type="text"
                value={checkoutForm.addressLine2}
                onChange={(e) =>
                  updateCheckoutForm({ addressLine2: e.target.value })
                }
                placeholder="Ej. Apto 402, Torre B"
                className="w-full min-h-11 min-w-11 bg-transparent text-body text-deep-forest focus:outline-none"
              />
            </div>
          </div>

          {/* Celular para Coordinación de Entrega en Frío */}
          <div>
            <label
              htmlFor="checkout-phone"
              className="block text-body-sm font-bold text-deep-forest mb-6"
            >
              Celular para coordinar entrega en frío (+57)
            </label>
            <div
              className={`flex items-center gap-10 px-14 rounded-lg min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2 ${
                (touchedFields.phone || hasAttemptedSubmit) &&
                !isContactPhoneValid
                  ? "border border-danger-red bg-danger-light/20"
                  : "border border-deep-forest bg-cream-canvas"
              }`}
            >
              <Phone
                weight="regular"
                size={18}
                className={
                  (touchedFields.phone || hasAttemptedSubmit) &&
                  !isContactPhoneValid
                    ? "text-danger-red shrink-0"
                    : "text-deep-forest shrink-0"
                }
              />
              <input
                id="checkout-phone"
                type="tel"
                value={currentContactPhone}
                onBlur={() =>
                  setTouchedFields((prev) => ({ ...prev, phone: true }))
                }
                onChange={(e) =>
                  updateCheckoutForm({ contactPhone: e.target.value })
                }
                placeholder="300 123 4567"
                className="w-full min-h-11 min-w-11 bg-transparent text-body text-deep-forest focus:outline-none"
              />
              {isContactPhoneValid && (
                <CheckCircle
                  weight="regular"
                  size={18}
                  className="text-olive-accent shrink-0"
                />
              )}
            </div>
            {(touchedFields.phone || hasAttemptedSubmit) &&
              !isContactPhoneValid && (
                <div className="mt-4 flex items-center gap-6 text-caption text-danger-dark font-medium">
                  <WarningCircle
                    weight="fill"
                    size={14}
                    className="text-danger-red shrink-0"
                  />
                  <span>
                    Ingresa un celular colombiano de 10 dígitos (ej. 300 123
                    4567).
                  </span>
                </div>
              )}
          </div>

          <div>
            <span className="block text-body-sm font-bold text-deep-forest mb-8">
              Día de entrega sugerido
            </span>
            <div className="grid grid-cols-2 gap-10">
              <SelectableCard
                variant="delivery-day"
                selected={checkoutForm.deliveryDay === "martes-24"}
                onSelect={() =>
                  updateCheckoutForm({ deliveryDay: "martes-24" })
                }
                title="Martes 24 Oct"
                subtitle="Recomendado"
              />
              <SelectableCard
                variant="delivery-day"
                selected={checkoutForm.deliveryDay === "miercoles-25"}
                onSelect={() =>
                  updateCheckoutForm({ deliveryDay: "miercoles-25" })
                }
                title="Miércoles 25 Oct"
                subtitle="8:00 AM - 1:00 PM"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Método de pago seguro (Con soporte para Tarjeta, PSE, Nequi, Daviplata) */}
      <section className="mt-24">
        <div className="flex items-center justify-between gap-8">
          <div className="flex items-center gap-8 text-deep-forest">
            <CreditCard weight="regular" size={22} className="shrink-0" />
            <h2 className="text-subheading font-bold">Método de pago seguro</h2>
          </div>

          <span className="inline-flex items-center gap-4 text-caption text-slate-gray">
            <ShieldCheck weight="regular" size={14} />
            <span>Tokenizado</span>
          </span>
        </div>

        {/* Local Payment Methods Selector Pills (PRD HU-06) */}
        <div className="mt-12 flex items-center gap-8 overflow-x-auto no-scrollbar">
          {paymentMethods.map((method) => {
            const isSelected = checkoutForm.paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() =>
                  updateCheckoutForm({ paymentMethod: method.id })
                }
                className={`shrink-0 inline-flex items-center gap-6 px-14 py-8 rounded-full text-caption font-bold min-h-11 min-w-11 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-deep-forest text-lime-glow"
                    : "bg-sage-mist text-deep-forest"
                }`}
              >
                <span>{method.label}</span>
                <span className="text-micro opacity-80">{method.badge}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-12 bg-surface-card rounded-2xl p-16">
          {checkoutForm.paymentMethod === "tarjeta" && (
            <>
              <div className="flex items-center justify-between gap-8 mb-12">
                <div className="inline-flex items-center gap-8 text-deep-forest text-body-sm font-bold">
                  <CreditCard weight="regular" size={18} />
                  <span>Tarjeta de Débito / Crédito</span>
                </div>

                <div className="flex items-center gap-6">
                  <span className="px-8 py-2 rounded-full bg-cream-canvas text-deep-forest text-micro font-extrabold">
                    VISA
                  </span>
                  <span className="px-8 py-2 rounded-full bg-cream-canvas text-deep-forest text-micro font-extrabold">
                    MC
                  </span>
                </div>
              </div>

              {/* Card Number Input */}
              <div className="flex items-center justify-between gap-8 px-14 rounded-lg border border-deep-forest bg-cream-canvas min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2">
                <input
                  type="text"
                  aria-label="Número de tarjeta"
                  value={checkoutForm.cardNumberMasked}
                  onChange={(e) =>
                    updateCheckoutForm({ cardNumberMasked: e.target.value })
                  }
                  className="w-full min-h-11 min-w-11 bg-transparent text-body font-medium text-deep-forest focus:outline-none"
                />
                <CheckCircle
                  weight="regular"
                  size={18}
                  className="text-olive-accent shrink-0"
                />
              </div>

              {/* Expiry & CVC */}
              <div className="mt-10 grid grid-cols-2 gap-10">
                <div className="flex items-center gap-6 px-12 rounded-lg border border-deep-forest bg-cream-canvas min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2">
                  <span className="text-body-sm text-slate-gray">Vence:</span>
                  <input
                    type="text"
                    aria-label="Fecha de vencimiento"
                    value={checkoutForm.cardExpiry}
                    onChange={(e) =>
                      updateCheckoutForm({ cardExpiry: e.target.value })
                    }
                    className="w-full min-h-11 min-w-11 bg-transparent text-body font-bold text-deep-forest focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-6 px-12 rounded-lg border border-deep-forest bg-cream-canvas min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2">
                  <span className="text-body-sm text-slate-gray">CVC:</span>
                  <input
                    type="text"
                    aria-label="Código CVC"
                    value={checkoutForm.cardCvc}
                    onChange={(e) =>
                      updateCheckoutForm({ cardCvc: e.target.value })
                    }
                    className="w-full min-h-11 min-w-11 bg-transparent text-body font-bold text-deep-forest focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {checkoutForm.paymentMethod === "pse" && (
            <div>
              <div className="inline-flex items-center gap-8 text-deep-forest text-body-sm font-bold mb-10">
                <Bank weight="regular" size={18} />
                <span>Débito Bancario PSE (Colombia)</span>
              </div>
              <div className="flex items-center justify-between gap-8 px-14 rounded-lg border border-deep-forest bg-cream-canvas min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2">
                <input
                  type="text"
                  aria-label="Entidad bancaria PSE"
                  value={checkoutForm.pseBank}
                  onChange={(e) =>
                    updateCheckoutForm({ pseBank: e.target.value })
                  }
                  className="w-full min-h-11 min-w-11 bg-transparent text-body font-bold text-deep-forest focus:outline-none"
                />
                <CheckCircle
                  weight="regular"
                  size={18}
                  className="text-olive-accent shrink-0"
                />
              </div>
            </div>
          )}

          {(checkoutForm.paymentMethod === "nequi" ||
            checkoutForm.paymentMethod === "daviplata") && (
            <div>
              <div className="inline-flex items-center gap-8 text-deep-forest text-body-sm font-bold mb-10">
                <DeviceMobile weight="regular" size={18} />
                <span>
                  Billetera Móvil{" "}
                  {checkoutForm.paymentMethod === "nequi"
                    ? "Nequi"
                    : "Daviplata"}{" "}
                  (+57)
                </span>
              </div>
              <div
                className={`flex items-center justify-between gap-8 px-14 rounded-lg min-h-11 focus-within:ring-2 focus-within:ring-deep-forest focus-within:ring-offset-2 ${
                  (touchedFields.walletPhone || hasAttemptedSubmit) &&
                  !isWalletPhoneValid
                    ? "border border-danger-red bg-danger-light/20"
                    : "border border-deep-forest bg-cream-canvas"
                }`}
              >
                <input
                  type="tel"
                  aria-label="Celular vinculado a la billetera"
                  value={checkoutForm.walletPhone}
                  onBlur={() =>
                    setTouchedFields((prev) => ({
                      ...prev,
                      walletPhone: true,
                    }))
                  }
                  onChange={(e) =>
                    updateCheckoutForm({ walletPhone: e.target.value })
                  }
                  placeholder="300 123 4567"
                  className="w-full min-h-11 min-w-11 bg-transparent text-body font-bold text-deep-forest focus:outline-none"
                />
                {isWalletPhoneValid ? (
                  <CheckCircle
                    weight="regular"
                    size={18}
                    className="text-olive-accent shrink-0"
                  />
                ) : (
                  <WarningCircle
                    weight="fill"
                    size={18}
                    className="text-danger-red shrink-0"
                  />
                )}
              </div>
              {(touchedFields.walletPhone || hasAttemptedSubmit) &&
                !isWalletPhoneValid && (
                  <div className="mt-4 flex items-center gap-6 text-caption text-danger-dark font-medium">
                    <WarningCircle
                      weight="fill"
                      size={14}
                      className="text-danger-red shrink-0"
                    />
                    <span>
                      El número Nequi/Daviplata debe tener 10 dígitos iniciados
                      en 3.
                    </span>
                  </div>
                )}
            </div>
          )}

          {/* Recurring Checkbox */}
          <button
            type="button"
            onClick={() =>
              updateCheckoutForm({
                rememberPaymentMethod: !checkoutForm.rememberPaymentMethod,
              })
            }
            className="mt-12 w-full flex items-start gap-10 text-left min-h-11 cursor-pointer"
          >
            <span
              style={{
                transitionProperty: "background-color, border-color",
                transitionDuration: "var(--motion-duration-fast)",
                transitionTimingFunction: "var(--motion-ease-standard)",
              }}
              className={`mt-2 w-16 h-16 rounded-md flex items-center justify-center shrink-0 ${
                checkoutForm.rememberPaymentMethod
                  ? "bg-deep-forest text-surface-white"
                  : "bg-cream-canvas border border-warm-gray"
              }`}
            >
              <AnimatePresence initial={false}>
                {checkoutForm.rememberPaymentMethod && (
                  <motion.span
                    key="checkout-remember-check"
                    initial={
                      reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }
                    }
                    animate={
                      reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }
                    }
                    exit={{ opacity: 0 }}
                    transition={
                      reduced
                        ? REDUCED_TRANSITION
                        : {
                            duration: MOTION_DURATION.fast,
                            ease: MOTION_EASE.gentle,
                          }
                    }
                    className="inline-flex"
                  >
                    <Check weight="bold" size={12} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className="text-caption text-deep-forest">
              Recordar método para futuros cobros automáticos de renovación
              semanal (cada martes 23:59).
            </span>
          </button>
        </div>
      </section>

      {/* 5. Resumen de tu Pedido */}
      <section className="mt-24 bg-surface-card rounded-2xl p-16">
        <div className="flex items-center justify-between gap-8">
          <h2 className="text-subheading font-bold text-deep-forest">
            Resumen de tu Pedido
          </h2>
          <span className="px-10 py-4 rounded-full bg-lime-glow text-forest-shadow text-caption font-extrabold">
            1ª Entrega
          </span>
        </div>

        <div className="mt-14 flex items-start justify-between gap-8">
          <div>
            <p className="text-body font-bold text-deep-forest">
              Caja Semanal {state.mealsPerWeek} Recetas
            </p>
            <p className="text-caption text-slate-gray">
              Para {state.peopleCount} personas ({totalPortions} porciones en
              total)
            </p>
            <p className="mt-2 text-caption font-bold text-olive-accent">
              {formatCOP(state.basePricePerPortionCOP)} COP por plato gourmet en
              casa
            </p>
          </div>
          <span className="text-body font-bold text-deep-forest shrink-0">
            {formatCOP(baseSubtotalCOP)} COP
          </span>
        </div>

        {swapsExtraCOP > 0 && (
          <div className="mt-10 flex items-center justify-between gap-8 text-body-sm">
            <span className="text-slate-gray">
              Personalizaciones / Swaps
            </span>
            <span className="text-deep-forest font-bold whitespace-nowrap shrink-0">
              +{formatCOP(swapsExtraCOP)} COP
            </span>
          </div>
        )}

        {state.appliedCoupon && discountCOP > 0 && (
          <div className="mt-10 flex items-center justify-between gap-8 text-body-sm">
            <div className="inline-flex items-center gap-6 text-deep-forest font-bold">
              <Tag weight="regular" size={16} />
              <span>Cupón</span>
              <span className="px-8 py-2 rounded-md bg-lime-glow text-forest-shadow text-micro font-extrabold uppercase">
                {state.appliedCoupon.code}
              </span>
            </div>
            <span className="text-deep-forest font-extrabold whitespace-nowrap shrink-0">
              -{state.appliedCoupon.discountPercent}% OFF (-
              {formatCOP(discountCOP)} COP)
            </span>
          </div>
        )}

        <div className="mt-14 pt-12 border-t border-warm-sand flex items-center justify-between gap-8 text-body-sm">
          <div className="inline-flex items-center gap-6 text-deep-forest">
            <Snowflake weight="regular" size={16} />
            <span>Envío refrigerado con hielo gel</span>
          </div>

          <div className="inline-flex items-center gap-6">
            <span className="text-warm-gray line-through text-caption">
              $12.000
            </span>
            <span className="text-olive-accent font-extrabold">Gratis</span>
          </div>
        </div>

        <div className="mt-14 pt-12 border-t border-warm-sand flex items-center justify-between gap-12">
          <div>
            <p className="text-subheading font-bold text-deep-forest">
              Total a debitar hoy
            </p>
            <p className="text-caption text-slate-gray">
              IVA incluido · Facturación electrónica
            </p>
          </div>

          <div className="text-right">
            <span className="text-heading-sm font-extrabold text-deep-forest block">
              {formatCOP(discountedTotalCOP)} COP
            </span>
          </div>
        </div>

        <div className="mt-14 p-12 rounded-xl bg-warm-sand/85 flex items-start gap-10">
          <CalendarCheck
            weight="regular"
            size={18}
            className="text-deep-forest shrink-0 mt-2"
          />
          <p className="text-caption text-deep-forest">
            <span className="font-bold">Tranquilidad garantizada:</span> Próxima
            ventana para editar recetas o pausar la siguiente entrega sin costo:{" "}
            <span className="font-bold">
              Lunes 23 Oct antes de las 11:59 PM.
            </span>
          </p>
        </div>

        {hasAttemptedSubmit && !isFormValid && (
          <div
            role="alert"
            className="mt-16 p-12 rounded-2xl bg-danger-light border border-danger-border flex items-start gap-10"
          >
            <WarningCircle
              weight="fill"
              size={20}
              className="text-danger-red shrink-0 mt-2"
            />
            <p className="text-body-sm text-danger-dark font-bold leading-snug">
              Por favor revisa la dirección y el celular resaltados en rojo para
              asegurar la entrega de tu caja en frío.
            </p>
          </div>
        )}
      </section>
    </div>

    {/* Floating Sticky Dock (docs/07 - Checkout.png) */}
    <StickyDock
      variant="cta-disclaimer"
      ctaLeftIcon={<ShoppingBag weight="bold" size={20} />}
      ctaText="Comenzar suscripción"
      ctaPriceBadge={`+${formatCOP(discountedTotalCOP)} COP`}
      onContinue={handleContinue}
      bottomDisclaimer="Al hacer clic aceptas los Términos de Suscripción Semanal. Cobros automáticos pausables en todo momento desde tu app."
    />
  </div>
);
}
