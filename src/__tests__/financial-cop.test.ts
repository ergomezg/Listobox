import { describe, it, expect } from "vitest";
import { calculateListoBoxPricing, listoboxReducer } from "@/context/ListoBoxContext";
import { INITIAL_LISTOBOX_STATE } from "@/mocks/listoboxData";

describe("T-01.4: Financial & Pricing Specialist — Fórmulas COP, Swaps y Descuentos", () => {
  it("debe calcular correctamente porciones y subtotal base en COP", () => {
    // 2 personas x 4 comidas = 8 porciones a $16.500 COP = $132.000 COP
    const state = {
      ...INITIAL_LISTOBOX_STATE,
      peopleCount: 2 as const,
      mealsPerWeek: 4 as const,
      basePricePerPortionCOP: 16500,
      selectedSlots: [],
      appliedCoupon: null,
    };

    const pricing = calculateListoBoxPricing(state);

    expect(pricing.totalPortions).toBe(8);
    expect(pricing.baseSubtotalCOP).toBe(132000);
    expect(pricing.swapsExtraCOP).toBe(0);
    expect(pricing.subtotalCOP).toBe(132000);
    expect(pricing.discountCOP).toBe(0);
    expect(pricing.discountedTotalCOP).toBe(132000);
    expect(pricing.pricePerPortionDiscountedCOP).toBe(16500);
  });

  it("debe acumular los sobrecostos de swaps de proteína en pesos colombianos", () => {
    const state = {
      ...INITIAL_LISTOBOX_STATE,
      peopleCount: 2 as const,
      mealsPerWeek: 3 as const,
      basePricePerPortionCOP: 17500, // 6 porciones x 17500 = 105.000
      selectedSlots: [
        { recipeId: "r1", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 4000 },
        { recipeId: "r2", selectedProteinId: "p2", selectedSideSwapId: "s1", extraCostCOP: 6000 },
        { recipeId: "r3", selectedProteinId: "p3", selectedSideSwapId: "s1", extraCostCOP: 0 },
      ],
      appliedCoupon: null,
    };

    const pricing = calculateListoBoxPricing(state);

    expect(pricing.totalPortions).toBe(6);
    expect(pricing.baseSubtotalCOP).toBe(105000);
    expect(pricing.swapsExtraCOP).toBe(10000); // 4000 + 6000
    expect(pricing.subtotalCOP).toBe(115000); // 105000 + 10000
    expect(pricing.discountedTotalCOP).toBe(115000);
  });

  it("debe aplicar el descuento porcentual del cupón sobre el subtotal base sin afectar swaps", () => {
    // 2 personas x 4 comidas = 8 porciones x $16.500 = $132.000
    // Cupón BIENVENIDO15 (15% sobre $132.000) = $19.800
    // Swaps extra = $4.000
    // Subtotal = $136.000
    // Total con descuento = $136.000 - $19.800 = $116.200 COP
    const state = {
      ...INITIAL_LISTOBOX_STATE,
      peopleCount: 2 as const,
      mealsPerWeek: 4 as const,
      basePricePerPortionCOP: 16500,
      selectedSlots: [
        { recipeId: "r1", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 4000 },
      ],
      appliedCoupon: {
        code: "BIENVENIDO15",
        discountPercent: 15,
      },
    };

    const pricing = calculateListoBoxPricing(state);

    expect(pricing.baseSubtotalCOP).toBe(132000);
    expect(pricing.discountCOP).toBe(19800);
    expect(pricing.swapsExtraCOP).toBe(4000);
    expect(pricing.subtotalCOP).toBe(136000);
    expect(pricing.discountedTotalCOP).toBe(116200);
    // Precio por porción descontado: 116200 / 8 = 14525 COP
    expect(pricing.pricePerPortionDiscountedCOP).toBe(14525);
  });

  it("debe actualizar el swap de proteína y su sobrecosto con SAVE_RECIPE_SWAP", () => {
    const initialState = {
      ...INITIAL_LISTOBOX_STATE,
      selectedSlots: [
        {
          recipeId: "pollo-campesino-criolla",
          selectedProteinId: "pollo-campesino",
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0,
        },
      ],
      swapSheetRecipeId: "pollo-campesino-criolla",
    };

    const updatedState = listoboxReducer(initialState, {
      type: "SAVE_RECIPE_SWAP",
      payload: {
        recipeId: "pollo-campesino-criolla",
        proteinId: "salmon-premium",
        sideSwapId: "papa-criolla",
        extraCostCOP: 4500,
      },
    });

    const slot = updatedState.selectedSlots.find((s) => s.recipeId === "pollo-campesino-criolla")!;
    expect(slot.selectedProteinId).toBe("salmon-premium");
    expect(slot.selectedSideSwapId).toBe("papa-criolla");
    expect(slot.extraCostCOP).toBe(4500);
    expect(updatedState.swapSheetRecipeId).toBeNull();
  });

  it("debe activar la pausa semanal con CONFIRM_SKIP_WEEK y cerrar el modal", () => {
    const state = {
      ...INITIAL_LISTOBOX_STATE,
      isWeekSkipped: false,
      isSkipWeekModalOpen: true,
    };

    const nextState = listoboxReducer(state, {
      type: "CONFIRM_SKIP_WEEK",
    });

    expect(nextState.isWeekSkipped).toBe(true);
    expect(nextState.isSkipWeekModalOpen).toBe(false);
  });
});
