import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  guestClaimPayloadSchema,
  validateAndPriceGuestClaim,
} from "@/lib/domain/validation";
import { POST as guestClaimPost } from "@/app/api/guest/claim/route";
import { isSupabaseConfigured } from "@/lib/supabase/config";

describe("T-07.2: Validación de Dominio en Servidor y POST /api/guest/claim", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    if (originalUrl !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    } else {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    }
    if (originalAnon !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnon;
    } else {
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    }
  });

  it("debe detectar entorno sin credenciales Supabase y degradar de forma segura", () => {
    expect(isSupabaseConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-supabase-anon-key";
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("debe rechazar con HTTP 422 (ALLERGEN_CONFLICT) si el cliente intenta inyectar una receta con alérgeno vetado", async () => {
    const req = new Request("http://localhost:3000/api/guest/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peopleCount: 2,
        mealsPerWeek: 4,
        vetoedAllergens: ["mariscos"],
        selectedSlots: [
          {
            recipeId: "cazuela-langostinos-coco",
            selectedProteinId: "pollo-campesino",
            selectedSideSwapId: "yuca-actual",
            extraCostCOP: 0,
          },
        ],
      }),
    });

    const res = await guestClaimPost(req);
    const json = (await res.json()) as {
      error: string;
      conflicts?: { recipeId: string; matchedAllergens: string[] }[];
    };

    expect(res.status).toBe(422);
    expect(json.error).toBe("ALLERGEN_CONFLICT");
    expect(json.conflicts?.[0]?.recipeId).toBe("cazuela-langostinos-coco");
    expect(json.conflicts?.[0]?.matchedAllergens).toContain("mariscos");
  });

  it("debe recalcular el precio autoritativamente en servidor ignorando extraCostCOP manipulado por el cliente", () => {
    const parsed = guestClaimPayloadSchema.parse({
      peopleCount: 2,
      mealsPerWeek: 4,
      vetoedAllergens: ["mariscos"],
      couponCode: "BIENVENIDO15",
      selectedSlots: [
        {
          recipeId: "pollo-campesino-criolla",
          selectedProteinId: "salmon-pacifico", // sobrecosto oficial +$6.900 COP en DEFAULT_PROTEIN_SWAPS
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 0, // intento de manipulación en cliente
        },
        {
          recipeId: "salmon-glaseado-panela",
          selectedProteinId: "salmon-pacifico", // proteína por defecto de esta receta -> $0 COP
          selectedSideSwapId: "yuca-actual",
          extraCostCOP: 99999,
        },
      ],
    });

    const result = validateAndPriceGuestClaim(parsed);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // 8 porciones x $16.500 = $132.000; descuento 15% = $19.800; swap salmón real = $6.900 (default = $0)
    // Total autoritativo = $132.000 + $6.900 - $19.800 = $119.100 COP
    expect(result.normalizedSlots[0].extraCostCOP).toBe(6900);
    expect(result.normalizedSlots[1].extraCostCOP).toBe(0);
    expect(result.pricing.baseSubtotalCOP).toBe(132000);
    expect(result.pricing.swapsExtraCOP).toBe(6900);
    expect(result.pricing.discountCOP).toBe(19800);
    expect(result.pricing.discountedTotalCOP).toBe(119100);
  });

  it("debe rechazar con HTTP 400 cuando selectedSlots supera la cuota mealsPerWeek", async () => {
    const req = new Request("http://localhost:3000/api/guest/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peopleCount: 2,
        mealsPerWeek: 3,
        vetoedAllergens: [],
        selectedSlots: [
          { recipeId: "pollo-campesino-criolla", selectedProteinId: "pollo-campesino" },
          { recipeId: "salmon-glaseado-panela", selectedProteinId: "salmon-pacifico" },
          { recipeId: "lomo-fino-wok-criollo", selectedProteinId: "lomo-res" },
          { recipeId: "filete-corvina-criolla", selectedProteinId: "pollo-campesino" },
        ],
      }),
    });

    const res = await guestClaimPost(req);
    const json = (await res.json()) as { error: string };

    expect(res.status).toBe(400);
    expect(json.error).toBe("QUOTA_EXCEEDED");
  });

  it("debe devolver HTTP 503 controlado con pricing validado cuando Supabase no está configurado", async () => {
    const req = new Request("http://localhost:3000/api/guest/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peopleCount: 2,
        mealsPerWeek: 4,
        vetoedAllergens: ["mariscos"],
        couponCode: "BIENVENIDO15",
        selectedSlots: [
          {
            recipeId: "pollo-campesino-criolla",
            selectedProteinId: "pollo-campesino",
            selectedSideSwapId: "yuca-actual",
          },
        ],
      }),
    });

    const res = await guestClaimPost(req);
    const json = (await res.json()) as {
      error: string;
      validatedPricing?: { discountedTotalCOP: number };
    };

    expect(res.status).toBe(503);
    expect(json.error).toBe("SUPABASE_NOT_CONFIGURED");
    expect(json.validatedPricing?.discountedTotalCOP).toBe(112200);
  });
});
