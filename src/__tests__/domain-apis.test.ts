import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { GET as boxGet, PUT as boxPut } from "@/app/api/box/route";
import { GET as profileGet, PATCH as profilePatch } from "@/app/api/profile/route";
import { POST as skipPost } from "@/app/api/subscription/skip/route";
import { findUnsafeRecipeIds } from "@/lib/domain/validation";

describe("T-07.3: Domain APIs (/api/box, /api/profile, /api/subscription/skip)", () => {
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

  it("PUT /api/box debe bloquear con HTTP 422 recetas con alérgenos vetados", async () => {
    const req = new Request("http://localhost:3000/api/box", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peopleCount: 2,
        mealsPerWeek: 4,
        vetoedAllergens: ["gluten"],
        selectedSlots: [
          {
            recipeId: "pappardelle-hongos-salvia", // contiene gluten y lactosa
            selectedProteinId: "tofu-organico",
          },
        ],
      }),
    });

    const res = await boxPut(req);
    const json = (await res.json()) as {
      error: string;
      conflicts?: { recipeId: string; matchedAllergens: string[] }[];
    };

    expect(res.status).toBe(422);
    expect(json.error).toBe("ALLERGEN_CONFLICT");
    expect(json.conflicts?.[0]?.matchedAllergens).toContain("gluten");
  });

  it("GET y PUT /api/box deben degradar con HTTP 503 y recalcular COP cuando Supabase no está configurado", async () => {
    const getRes = await boxGet(
      new Request("http://localhost:3000/api/box?weekIso=2026-W50")
    );
    expect(getRes.status).toBe(503);

    const putRes = await boxPut(
      new Request("http://localhost:3000/api/box", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          peopleCount: 4,
          mealsPerWeek: 3,
          vetoedAllergens: ["mariscos"],
          couponCode: "BIENVENIDO15",
          selectedSlots: [
            {
              recipeId: "pollo-campesino-criolla",
              selectedProteinId: "pollo-campesino",
            },
          ],
        }),
      })
    );
    const json = (await putRes.json()) as {
      error: string;
      validatedPricing?: { totalPortions: number; discountedTotalCOP: number };
    };

    expect(putRes.status).toBe(503);
    expect(json.error).toBe("SUPABASE_NOT_CONFIGURED");
    // 4 personas x 3 comidas = 12 porciones x $16.500 = $198.000; 15% = $29.700; total = $168.300
    expect(json.validatedPricing?.totalPortions).toBe(12);
    expect(json.validatedPricing?.discountedTotalCOP).toBe(168300);
  });

  it("PATCH /api/profile debe rechazar alérgenos fuera del catálogo oficial (HTTP 400) y degradar 503 si es válido", async () => {
    const badRes = await profilePatch(
      new Request("http://localhost:3000/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vetoedAllergens: ["kriptonita"],
        }),
      })
    );
    expect(badRes.status).toBe(400);

    const getRes = await profileGet();
    expect(getRes.status).toBe(503);

    const okRes = await profilePatch(
      new Request("http://localhost:3000/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vetoedAllergens: ["mariscos", "lactosa"],
          city: "Bogotá D.C. — Chapinero",
        }),
      })
    );
    expect(okRes.status).toBe(503);
  });

  it("findUnsafeRecipeIds debe identificar recetas incompatibles para purga síncrona en servidor", () => {
    const unsafe = findUnsafeRecipeIds(
      [
        "pollo-campesino-criolla",
        "bowl-mediterraneo-quinua", // contiene lactosa
        "pappardelle-hongos-salvia", // contiene gluten y lactosa
      ],
      ["lactosa"]
    );

    expect(unsafe).toEqual([
      "bowl-mediterraneo-quinua",
      "pappardelle-hongos-salvia",
    ]);
  });

  it("POST /api/subscription/skip debe validar booleano y garantizar $0 COP al pausar la semana", async () => {
    const badRes = await skipPost(
      new Request("http://localhost:3000/api/subscription/skip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSkipped: "si" }),
      })
    );
    expect(badRes.status).toBe(400);

    const res = await skipPost(
      new Request("http://localhost:3000/api/subscription/skip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSkipped: true, weekIso: "2026-W50" }),
      })
    );
    const json = (await res.json()) as {
      error: string;
      isSkipped: boolean;
      weekCostCOP: number;
    };

    expect(res.status).toBe(503);
    expect(json.error).toBe("SUPABASE_NOT_CONFIGURED");
    expect(json.isSkipped).toBe(true);
    expect(json.weekCostCOP).toBe(0);
  });
});
