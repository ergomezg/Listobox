import { SelectedRecipeSlot } from "@/types/listobox";

export interface PricingInput {
  peopleCount: 1 | 2 | 4 | 6;
  mealsPerWeek: 3 | 4 | 5;
  basePricePerPortionCOP: number;
  selectedSlots: Pick<SelectedRecipeSlot, "extraCostCOP">[];
  appliedCoupon: {
    code: string;
    discountPercent: number;
  } | null;
}

export interface ListoBoxPricingSummary {
  totalPortions: number;
  baseSubtotalCOP: number;
  swapsExtraCOP: number;
  subtotalCOP: number;
  discountCOP: number;
  discountedTotalCOP: number;
  pricePerPortionDiscountedCOP: number;
}

export function calculateListoBoxPricing(
  state: PricingInput
): ListoBoxPricingSummary {
  const totalPortions = state.peopleCount * state.mealsPerWeek;
  const baseSubtotalCOP = totalPortions * state.basePricePerPortionCOP;
  const swapsExtraCOP = state.selectedSlots.reduce(
    (acc, slot) => acc + slot.extraCostCOP,
    0
  );
  const subtotalCOP = baseSubtotalCOP + swapsExtraCOP;
  const discountCOP = state.appliedCoupon
    ? Math.round((baseSubtotalCOP * state.appliedCoupon.discountPercent) / 100)
    : 0;
  const discountedTotalCOP = subtotalCOP - discountCOP;
  const pricePerPortionDiscountedCOP =
    totalPortions > 0 ? Math.round(discountedTotalCOP / totalPortions) : 14025;

  return {
    totalPortions,
    baseSubtotalCOP,
    swapsExtraCOP,
    subtotalCOP,
    discountCOP,
    discountedTotalCOP,
    pricePerPortionDiscountedCOP,
  };
}
