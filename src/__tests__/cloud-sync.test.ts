import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { INITIAL_LISTOBOX_STATE } from "@/mocks/listoboxData";
import {
  buildGuestClaimPayload,
  syncBoxToCloud,
  syncGuestClaimToCloud,
  syncProfileToCloud,
  syncSkipWeekToCloud,
} from "@/lib/sync/cloudSync";

describe("T-07.4: Adaptador Híbrido cloudSync y PCI Scope Zero", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    vi.restoreAllMocks();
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

  it("buildGuestClaimPayload debe excluir estrictamente datos de tarjeta (cardNumberMasked, cardCvc)", () => {
    const payload = buildGuestClaimPayload(INITIAL_LISTOBOX_STATE);
    const serialized = JSON.stringify(payload);

    expect(serialized).not.toContain("cardNumberMasked");
    expect(serialized).not.toContain("cardCvc");
    expect(serialized).not.toContain("cardExpiry");
    expect(payload.peopleCount).toBe(INITIAL_LISTOBOX_STATE.peopleCount);
    expect(payload.mealsPerWeek).toBe(INITIAL_LISTOBOX_STATE.mealsPerWeek);
    expect(payload.couponCode).toBe("BIENVENIDO15");
  });

  it("no debe emitir ninguna llamada fetch cuando Supabase no está configurado (modo local Guest-First)", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const authState = { ...INITIAL_LISTOBOX_STATE, isAuthenticated: true };

    expect(await syncGuestClaimToCloud(authState)).toBe(false);
    expect(await syncBoxToCloud(authState)).toBe(false);
    expect(await syncProfileToCloud(authState)).toBe(false);
    expect(await syncSkipWeekToCloud(true, true)).toBe(false);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("debe invocar /api/guest/claim y /api/subscription/skip cuando Supabase está configurado", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://listobox-demo.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-demo-value";

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const claimOk = await syncGuestClaimToCloud(INITIAL_LISTOBOX_STATE);
    expect(claimOk).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/guest/claim",
      expect.objectContaining({ method: "POST" })
    );

    const skipOk = await syncSkipWeekToCloud(true, true);
    expect(skipOk).toBe(true);
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/subscription/skip",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ isSkipped: true }),
      })
    );
  });
});
