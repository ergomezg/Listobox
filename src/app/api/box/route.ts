import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BASE_PRICE_PER_PORTION_COP,
  getCurrentIsoWeek,
  updateBoxPayloadSchema,
  validateAndPriceGuestClaim,
} from "@/lib/domain/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const weekIso = searchParams.get("weekIso") ?? getCurrentIsoWeek();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase no está configurado en este entorno. Usa el estado local.",
        weekIso,
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      {
        error: "UNAUTHORIZED",
        message: "Debes iniciar sesión para consultar tu caja en la nube.",
      },
      { status: 401 }
    );
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) {
    return NextResponse.json({
      ok: true,
      weekIso,
      subscription: null,
      box: null,
      slots: [],
    });
  }

  const { data: box } = await supabase
    .from("weekly_boxes")
    .select("*")
    .eq("subscription_id", subscription.id)
    .eq("week_iso", weekIso)
    .maybeSingle();

  const { data: slots } = box
    ? await supabase
        .from("weekly_box_slots")
        .select("*")
        .eq("box_id", box.id)
    : { data: [] };

  return NextResponse.json({
    ok: true,
    weekIso,
    subscription,
    box: box ?? null,
    slots: slots ?? [],
  });
}

export async function PUT(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "INVALID_JSON",
        message: "El cuerpo de la solicitud debe ser JSON válido.",
      },
      { status: 400 }
    );
  }

  const parsed = updateBoxPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Parámetros de caja inválidos.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const domainCheck = validateAndPriceGuestClaim({
    ...parsed.data,
    proteinAffinities: [],
    maxCookingTime: "15-20",
    deliveryDay: "martes-24",
    paymentMethod: "tarjeta",
  });

  if (!domainCheck.ok) {
    return NextResponse.json(
      {
        error: domainCheck.code,
        message: domainCheck.message,
        conflicts: domainCheck.conflicts,
      },
      { status: domainCheck.status }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase no está configurado en este entorno. La caja fue validada localmente.",
        validatedPricing: domainCheck.pricing,
        weekIso: domainCheck.weekIso,
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      {
        error: "UNAUTHORIZED",
        message: "Debes iniciar sesión para actualizar tu caja semanal.",
      },
      { status: 401 }
    );
  }

  // Revalidar también contra los vetos médicos persistidos en DB (fuente de verdad)
  const { data: dietaryRow } = await supabase
    .from("dietary_profiles")
    .select("vetoed_allergens")
    .eq("user_id", user.id)
    .maybeSingle();

  const dbVetoedAllergens = Array.isArray(dietaryRow?.vetoed_allergens)
    ? (dietaryRow.vetoed_allergens as typeof parsed.data.vetoedAllergens)
    : [];

  const mergedAllergens = Array.from(
    new Set([...parsed.data.vetoedAllergens, ...dbVetoedAllergens])
  );

  const serverCheck = validateAndPriceGuestClaim({
    ...parsed.data,
    vetoedAllergens: mergedAllergens,
    proteinAffinities: [],
    maxCookingTime: "15-20",
    deliveryDay: "martes-24",
    paymentMethod: "tarjeta",
  });

  if (!serverCheck.ok) {
    return NextResponse.json(
      {
        error: serverCheck.code,
        message: serverCheck.message,
        conflicts: serverCheck.conflicts,
      },
      { status: serverCheck.status }
    );
  }

  const { data: existingSub } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let subscriptionId = existingSub?.id as string | undefined;

  if (subscriptionId) {
    await supabase
      .from("subscriptions")
      .update({
        people_count: parsed.data.peopleCount,
        meals_per_week: parsed.data.mealsPerWeek,
        base_price_per_portion_cop: BASE_PRICE_PER_PORTION_COP,
      })
      .eq("id", subscriptionId);
  } else {
    const { data: createdSub, error: subErr } = await supabase
      .from("subscriptions")
      .insert({
        user_id: user.id,
        status: "draft",
        people_count: parsed.data.peopleCount,
        meals_per_week: parsed.data.mealsPerWeek,
        base_price_per_portion_cop: BASE_PRICE_PER_PORTION_COP,
      })
      .select("id")
      .single();

    if (subErr || !createdSub) {
      return NextResponse.json(
        {
          error: "SUBSCRIPTION_SYNC_FAILED",
          message: subErr?.message ?? "No se pudo sincronizar la suscripción.",
        },
        { status: 500 }
      );
    }
    subscriptionId = createdSub.id as string;
  }

  const { data: boxRow, error: boxErr } = await supabase
    .from("weekly_boxes")
    .upsert(
      {
        subscription_id: subscriptionId,
        user_id: user.id,
        week_iso: serverCheck.weekIso,
        coupon_code: serverCheck.appliedCoupon?.code ?? null,
        discount_percent: serverCheck.appliedCoupon?.discountPercent ?? 0,
        subtotal_cop: serverCheck.pricing.subtotalCOP,
        discount_cop: serverCheck.pricing.discountCOP,
        total_cop: serverCheck.pricing.discountedTotalCOP,
      },
      { onConflict: "subscription_id,week_iso" }
    )
    .select("id")
    .single();

  if (boxErr || !boxRow) {
    return NextResponse.json(
      {
        error: "BOX_SYNC_FAILED",
        message: boxErr?.message ?? "No se pudo actualizar la caja semanal.",
      },
      { status: 500 }
    );
  }

  const boxId = boxRow.id as string;
  await supabase.from("weekly_box_slots").delete().eq("box_id", boxId);

  if (serverCheck.normalizedSlots.length > 0) {
    const { error: slotsErr } = await supabase.from("weekly_box_slots").insert(
      serverCheck.normalizedSlots.map((slot) => ({
        box_id: boxId,
        user_id: user.id,
        recipe_id: slot.recipeId,
        selected_protein_id: slot.selectedProteinId,
        selected_side_swap_id: slot.selectedSideSwapId,
        extra_cost_cop: slot.extraCostCOP,
      }))
    );

    if (slotsErr) {
      return NextResponse.json(
        { error: "SLOTS_SYNC_FAILED", message: slotsErr.message },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    boxId,
    weekIso: serverCheck.weekIso,
    pricing: serverCheck.pricing,
    slots: serverCheck.normalizedSlots,
  });
}
