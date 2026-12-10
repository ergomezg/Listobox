import { z } from "zod";
import { RECIPES_CATALOG } from "@/mocks/listoboxData";
import {
  calculateListoBoxPricing,
  ListoBoxPricingSummary,
} from "@/lib/domain/pricing";
import { AllergenId, SelectedRecipeSlot } from "@/types/listobox";

export const BASE_PRICE_PER_PORTION_COP = 16500;

export const VALID_COUPONS: Record<string, number> = {
  BIENVENIDO15: 15,
};

export const allergenIdSchema = z.enum([
  "mariscos",
  "mani",
  "lactosa",
  "gluten",
  "soya",
  "huevo",
]);

export const proteinAffinityIdSchema = z.enum([
  "pollo-pastoreo",
  "pescados-sostenibles",
  "res-madurada",
  "plant-based",
]);

export const cookingTimePrefSchema = z.enum(["15-20", "25-35"]);

export const paymentMethodSchema = z.enum([
  "tarjeta",
  "pse",
  "nequi",
  "daviplata",
]);

export const peopleCountSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(4),
  z.literal(6),
]);

export const mealsPerWeekSchema = z.union([
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

export const selectedRecipeSlotSchema = z.object({
  recipeId: z.string().min(1),
  selectedProteinId: z.string().min(1),
  selectedSideSwapId: z.string().min(1).default("yuca-actual"),
  // Se ignora cualquier valor de extraCostCOP enviado por cliente; el servidor recalcula.
  extraCostCOP: z.number().nonnegative().optional(),
});

export const guestClaimPayloadSchema = z.object({
  peopleCount: peopleCountSchema,
  mealsPerWeek: mealsPerWeekSchema,
  vetoedAllergens: z.array(allergenIdSchema).default([]),
  proteinAffinities: z.array(proteinAffinityIdSchema).default([]),
  maxCookingTime: cookingTimePrefSchema.default("15-20"),
  selectedSlots: z.array(selectedRecipeSlotSchema).max(5),
  couponCode: z.string().trim().toUpperCase().nullable().optional(),
  weekIso: z
    .string()
    .regex(/^\d{4}-W\d{2}$/, "Formato de semana ISO inválido (ej. 2026-W50)")
    .optional(),
  phone: z.string().trim().max(30).optional(),
  addressLine1: z.string().trim().max(160).optional(),
  addressLine2: z.string().trim().max(160).optional(),
  city: z.string().trim().max(80).optional(),
  deliveryDay: z.enum(["martes-24", "miercoles-25"]).default("martes-24"),
  paymentMethod: paymentMethodSchema.default("tarjeta"),
});

export type GuestClaimPayload = z.infer<typeof guestClaimPayloadSchema>;

export const updateBoxPayloadSchema = z.object({
  peopleCount: peopleCountSchema,
  mealsPerWeek: mealsPerWeekSchema,
  vetoedAllergens: z.array(allergenIdSchema).default([]),
  selectedSlots: z.array(selectedRecipeSlotSchema).max(5),
  couponCode: z.string().trim().toUpperCase().nullable().optional(),
  weekIso: z
    .string()
    .regex(/^\d{4}-W\d{2}$/, "Formato de semana ISO inválido (ej. 2026-W50)")
    .optional(),
});

export type UpdateBoxPayload = z.infer<typeof updateBoxPayloadSchema>;

export const updateProfilePayloadSchema = z.object({
  fullName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  addressLine1: z.string().trim().max(160).optional(),
  addressLine2: z.string().trim().max(160).optional(),
  city: z.string().trim().max(80).optional(),
  vetoedAllergens: z.array(allergenIdSchema).optional(),
  proteinAffinities: z.array(proteinAffinityIdSchema).optional(),
  maxCookingTime: cookingTimePrefSchema.optional(),
});

export type UpdateProfilePayload = z.infer<typeof updateProfilePayloadSchema>;

export const skipWeekPayloadSchema = z.object({
  isSkipped: z.boolean(),
  weekIso: z
    .string()
    .regex(/^\d{4}-W\d{2}$/, "Formato de semana ISO inválido (ej. 2026-W50)")
    .optional(),
});

export type SkipWeekPayload = z.infer<typeof skipWeekPayloadSchema>;

export function findUnsafeRecipeIds(
  recipeIds: string[],
  vetoedAllergens: AllergenId[]
): string[] {
  if (vetoedAllergens.length === 0) return [];
  return recipeIds.filter((recipeId) => {
    const recipe = RECIPES_CATALOG.find((r) => r.id === recipeId);
    if (!recipe) return false;
    return recipe.allergens.some((allergen) =>
      vetoedAllergens.includes(allergen)
    );
  });
}

export interface AllergenConflict {
  recipeId: string;
  recipeTitle: string;
  matchedAllergens: AllergenId[];
}

export type DomainValidationResult =
  | {
      ok: true;
      normalizedSlots: SelectedRecipeSlot[];
      appliedCoupon: { code: string; discountPercent: number } | null;
      pricing: ListoBoxPricingSummary;
      weekIso: string;
    }
  | {
      ok: false;
      status: 400 | 422;
      code:
        | "QUOTA_EXCEEDED"
        | "DUPLICATE_RECIPE"
        | "INVALID_RECIPE"
        | "ALLERGEN_CONFLICT";
      message: string;
      conflicts?: AllergenConflict[];
    };

export function getCurrentIsoWeek(date: Date = new Date()): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function validateAndPriceGuestClaim(
  payload: GuestClaimPayload
): DomainValidationResult {
  if (payload.selectedSlots.length > payload.mealsPerWeek) {
    return {
      ok: false,
      status: 400,
      code: "QUOTA_EXCEEDED",
      message: `La caja excede la cuota configurada (${payload.mealsPerWeek} recetas).`,
    };
  }

  const seenRecipes = new Set<string>();
  const conflicts: AllergenConflict[] = [];
  const normalizedSlots: SelectedRecipeSlot[] = [];

  for (const slot of payload.selectedSlots) {
    if (seenRecipes.has(slot.recipeId)) {
      return {
        ok: false,
        status: 400,
        code: "DUPLICATE_RECIPE",
        message: `Receta duplicada en la caja: ${slot.recipeId}.`,
      };
    }
    seenRecipes.add(slot.recipeId);

    const recipe = RECIPES_CATALOG.find((r) => r.id === slot.recipeId);
    if (!recipe) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_RECIPE",
        message: `Receta no encontrada en el catálogo oficial: ${slot.recipeId}.`,
      };
    }

    // Barrera de Seguridad Vital en Servidor (Regla #19 / ADR-007)
    const matchedAllergens = recipe.allergens.filter((allergen) =>
      payload.vetoedAllergens.includes(allergen)
    );
    if (matchedAllergens.length > 0) {
      conflicts.push({
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        matchedAllergens,
      });
      continue;
    }

    // Recálculo autoritativo de sobrecostos de proteína y guarnición en COP
    // Si la proteína elegida es la proteína por defecto de la receta, su sobrecosto es $0 COP.
    const proteinOpt = recipe.proteinOptions.find(
      (p) => p.id === slot.selectedProteinId
    );
    const resolvedProteinId = proteinOpt?.id ?? recipe.defaultProteinId;
    const proteinExtraCOP =
      resolvedProteinId === recipe.defaultProteinId
        ? 0
        : (proteinOpt?.extraCostCOP ?? 0);

    const sideSwapOpt = recipe.sideDishes
      .flatMap((side) => side.swapOptions ?? [])
      .find((opt) => opt.id === slot.selectedSideSwapId);

    const authoritativeExtraCostCOP =
      proteinExtraCOP + (sideSwapOpt?.extraCostCOP ?? 0);

    normalizedSlots.push({
      recipeId: recipe.id,
      selectedProteinId: resolvedProteinId,
      selectedSideSwapId: sideSwapOpt?.id ?? "yuca-actual",
      extraCostCOP: authoritativeExtraCostCOP,
    });
  }

  if (conflicts.length > 0) {
    return {
      ok: false,
      status: 422,
      code: "ALLERGEN_CONFLICT",
      message:
        "Bloqueo de seguridad vital: una o más recetas contienen alérgenos vetados en tu perfil.",
      conflicts,
    };
  }

  const normalizedCouponCode = payload.couponCode?.trim().toUpperCase() ?? null;
  const discountPercent =
    normalizedCouponCode && normalizedCouponCode in VALID_COUPONS
      ? VALID_COUPONS[normalizedCouponCode]
      : 0;

  const appliedCoupon =
    normalizedCouponCode && discountPercent > 0
      ? { code: normalizedCouponCode, discountPercent }
      : null;

  const pricing = calculateListoBoxPricing({
    peopleCount: payload.peopleCount,
    mealsPerWeek: payload.mealsPerWeek,
    basePricePerPortionCOP: BASE_PRICE_PER_PORTION_COP,
    selectedSlots: normalizedSlots,
    appliedCoupon,
  });

  return {
    ok: true,
    normalizedSlots,
    appliedCoupon,
    pricing,
    weekIso: payload.weekIso ?? getCurrentIsoWeek(),
  };
}
