import { describe, it, expect } from "vitest";
import { listoboxReducer } from "@/context/ListoBoxContext";
import { INITIAL_LISTOBOX_STATE, RECIPES_CATALOG } from "@/mocks/listoboxData";
import { AllergenId } from "@/types/listobox";

describe("T-01.3: Safety & Medical Logic — Veto de Alérgenos y Alternativas Seguras", () => {
  it("debe bloquear síncronamente la adición de recetas con alérgenos vetados y abrir el modal", () => {
    // Mariscos está vetado en INITIAL_LISTOBOX_STATE
    expect(INITIAL_LISTOBOX_STATE.vetoedAllergens).toContain("mariscos");

    const cazuelaRecipe = RECIPES_CATALOG.find((r) => r.id === "cazuela-langostinos-coco")!;
    expect(cazuelaRecipe.allergens).toContain("mariscos");

    // Intentar agregar receta con mariscos
    const state = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "TOGGLE_RECIPE_IN_BOX",
      payload: "cazuela-langostinos-coco",
    });

    // REGLA VITAL: No se agrega a la caja
    const isInBox = state.selectedSlots.some((s) => s.recipeId === "cazuela-langostinos-coco");
    expect(isInBox).toBe(false);

    // Se dispara el modal de bloqueo para advertir al usuario
    expect(state.allergenModalRecipeId).toBe("cazuela-langostinos-coco");
  });

  it("debe purgar síncronamente de la caja cualquier receta al activar un veto de alérgeno", () => {
    // 'bowl-mediterraneo-quinua' contiene lactosa
    const bowl = RECIPES_CATALOG.find((r) => r.id === "bowl-mediterraneo-quinua")!;
    expect(bowl.allergens).toContain("lactosa");

    const stateWithBowl = {
      ...INITIAL_LISTOBOX_STATE,
      vetoedAllergens: [], // Sin vetos iniciales
      selectedSlots: [
        {
          recipeId: "bowl-mediterraneo-quinua",
          selectedProteinId: "tofu-organico",
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0,
        },
        {
          recipeId: "pollo-campesino-criolla", // Sin lactosa
          selectedProteinId: "pollo-campesino",
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0,
        },
      ],
    };

    // El usuario veta la lactosa
    const stateAfterVeto = listoboxReducer(stateWithBowl, {
      type: "TOGGLE_ALLERGEN",
      payload: "lactosa",
    });

    expect(stateAfterVeto.vetoedAllergens).toContain("lactosa");
    // REGLA VITAL: La receta con lactosa debe ser purgada automáticamente
    expect(stateAfterVeto.selectedSlots.some((s) => s.recipeId === "bowl-mediterraneo-quinua")).toBe(false);
    // La receta segura permanece
    expect(stateAfterVeto.selectedSlots.some((s) => s.recipeId === "pollo-campesino-criolla")).toBe(true);
    expect(stateAfterVeto.selectedSlots.length).toBe(1);
  });

  it("debe permitir aceptar la alternativa segura y reemplazar la receta riesgosa", () => {
    const state = {
      ...INITIAL_LISTOBOX_STATE,
      allergenModalRecipeId: "cazuela-langostinos-coco",
      selectedSlots: [
        {
          recipeId: "pollo-campesino-criolla",
          selectedProteinId: "pollo-campesino",
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0,
        },
      ],
      mealsPerWeek: 4 as const,
    };

    // Usuario acepta la alternativa segura
    const nextState = listoboxReducer(state, {
      type: "ACCEPT_SAFE_ALTERNATIVE",
      payload: {
        blockedRecipeId: "cazuela-langostinos-coco",
        alternativeRecipeId: "filete-corvina-criolla",
      },
    });

    // Se agrega la receta alternativa segura
    expect(nextState.selectedSlots.some((s) => s.recipeId === "filete-corvina-criolla")).toBe(true);
    // Se cierra el modal de alérgenos
    expect(nextState.allergenModalRecipeId).toBeNull();
  });

  it("debe permitir limpiar todos los alérgenos vetados", () => {
    const stateWithVetoes = {
      ...INITIAL_LISTOBOX_STATE,
      vetoedAllergens: ["mariscos", "gluten", "lactosa"] as AllergenId[],
    };

    const nextState = listoboxReducer(stateWithVetoes, {
      type: "CLEAR_ALLERGENS",
    });

    expect(nextState.vetoedAllergens).toEqual([]);
  });
});
