import { describe, it, expect } from "vitest";
import { listoboxReducer } from "@/context/ListoBoxContext";
import { INITIAL_LISTOBOX_STATE } from "@/mocks/listoboxData";
import { ListoBoxState } from "@/types/listobox";

describe("T-01.2: State & Business Rules — Cuota y Selección de Plan", () => {
  it("debe actualizar peopleCount con valores permitidos (1, 2, 4, 6)", () => {
    let state = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "SET_PEOPLE_COUNT",
      payload: 4,
    });
    expect(state.peopleCount).toBe(4);

    state = listoboxReducer(state, {
      type: "SET_PEOPLE_COUNT",
      payload: 1,
    });
    expect(state.peopleCount).toBe(1);
  });

  it("debe actualizar mealsPerWeek y recortar recetas excedentes si la caja supera el nuevo límite", () => {
    // Estado inicial tiene 3 recetas y mealsPerWeek = 4
    let state: ListoBoxState = {
      ...INITIAL_LISTOBOX_STATE,
      mealsPerWeek: 4,
      selectedSlots: [
        { recipeId: "r1", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
        { recipeId: "r2", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
        { recipeId: "r3", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
        { recipeId: "r4", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
      ],
    };

    // Reducir cuota a 3 recetas
    state = listoboxReducer(state, {
      type: "SET_MEALS_PER_WEEK",
      payload: 3,
    });

    expect(state.mealsPerWeek).toBe(3);
    expect(state.selectedSlots.length).toBe(3);
    expect(state.selectedSlots.map((s) => s.recipeId)).toEqual(["r1", "r2", "r3"]);
  });

  it("debe agregar una receta no existente si hay espacio disponible en la caja", () => {
    const stateEmpty = {
      ...INITIAL_LISTOBOX_STATE,
      selectedSlots: [],
      vetoedAllergens: [],
      mealsPerWeek: 3 as const,
    };

    const nextState = listoboxReducer(stateEmpty, {
      type: "TOGGLE_RECIPE_IN_BOX",
      payload: "pollo-campesino-criolla",
    });

    expect(nextState.selectedSlots.length).toBe(1);
    expect(nextState.selectedSlots[0].recipeId).toBe("pollo-campesino-criolla");
    expect(nextState.selectedSlots[0].extraCostCOP).toBe(0);
  });

  it("debe remover una receta si ya se encuentra en la caja", () => {
    const stateWithOne = {
      ...INITIAL_LISTOBOX_STATE,
      selectedSlots: [
        {
          recipeId: "pollo-campesino-criolla",
          selectedProteinId: "pollo-campesino",
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0,
        },
      ],
    };

    const nextState = listoboxReducer(stateWithOne, {
      type: "TOGGLE_RECIPE_IN_BOX",
      payload: "pollo-campesino-criolla",
    });

    expect(nextState.selectedSlots.length).toBe(0);
  });

  it("debe reemplazar el último slot cuando la caja ya alcanzó su cuota máxima", () => {
    const fullState = {
      ...INITIAL_LISTOBOX_STATE,
      mealsPerWeek: 3 as const,
      vetoedAllergens: [],
      selectedSlots: [
        { recipeId: "pollo-campesino-criolla", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
        { recipeId: "salmon-glaseado-panela", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
        { recipeId: "bowl-mediterraneo-quinua", selectedProteinId: "p1", selectedSideSwapId: "s1", extraCostCOP: 0 },
      ],
    };

    // Agregar una cuarta receta cuando el límite es 3
    const nextState = listoboxReducer(fullState, {
      type: "TOGGLE_RECIPE_IN_BOX",
      payload: "filete-corvina-criolla",
    });

    expect(nextState.selectedSlots.length).toBe(3);
    // Debe mantener las 2 primeras y reemplazar la tercera con la nueva
    expect(nextState.selectedSlots[0].recipeId).toBe("pollo-campesino-criolla");
    expect(nextState.selectedSlots[1].recipeId).toBe("salmon-glaseado-panela");
    expect(nextState.selectedSlots[2].recipeId).toBe("filete-corvina-criolla");
  });

  it("debe sincronizar activeTab coherentemente al navegar de pantalla", () => {
    let state = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "NAVIGATE_SCREEN",
      payload: "wizard-step-3",
    });
    expect(state.currentScreen).toBe("wizard-step-3");
    expect(state.activeTab).toBe("box");

    state = listoboxReducer(state, {
      type: "NAVIGATE_SCREEN",
      payload: "calendar",
    });
    expect(state.currentScreen).toBe("calendar");
    expect(state.activeTab).toBe("calendar");

    state = listoboxReducer(state, {
      type: "NAVIGATE_SCREEN",
      payload: "profile",
    });
    expect(state.currentScreen).toBe("profile");
    expect(state.activeTab).toBe("profile");
  });

  it("debe navegar a la pantalla correcta al cambiar de pestaña en BottomNav", () => {
    // Usuario no suscrito -> tab 'menu' va a home-guest
    let state = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "SET_BOTTOM_TAB",
      payload: "menu",
    });
    expect(state.currentScreen).toBe("home-guest");

    // Usuario suscrito -> tab 'menu' va a home-active
    const subscribedState = { ...INITIAL_LISTOBOX_STATE, isSubscribedUser: true };
    state = listoboxReducer(subscribedState, {
      type: "SET_BOTTOM_TAB",
      payload: "menu",
    });
    expect(state.currentScreen).toBe("home-active");

    // tab 'box' va a my-box
    state = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "SET_BOTTOM_TAB",
      payload: "box",
    });
    expect(state.currentScreen).toBe("my-box");
  });

  it("debe hidratar el estado previo desde almacenamiento local reseteando modales temporales", () => {
    const savedState = {
      ...INITIAL_LISTOBOX_STATE,
      peopleCount: 4 as const,
      mealsPerWeek: 5 as const,
      isSkipWeekModalOpen: true,
      isHelpSheetOpen: true,
    };

    const hydrated = listoboxReducer(INITIAL_LISTOBOX_STATE, {
      type: "HYDRATE_STATE",
      payload: savedState,
    });

    expect(hydrated.peopleCount).toBe(4);
    expect(hydrated.mealsPerWeek).toBe(5);
    expect(hydrated.isSkipWeekModalOpen).toBe(false);
    expect(hydrated.isHelpSheetOpen).toBe(false);
  });
});
