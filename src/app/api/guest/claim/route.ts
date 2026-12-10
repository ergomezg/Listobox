import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BASE_PRICE_PER_PORTION_COP,
  guestClaimPayloadSchema,
  validateAndPriceGuestClaim,
} from "@/lib/domain/validation";

export async function POST(request: Request) {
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

  const parsed = guestClaimPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Parámetros de caja o perfil inválidos.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const domainCheck = validateAndPriceGuestClaim(parsed.data);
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
        message: "Debes iniciar sesión para sincronizar tu caja en la nube.",
      },
      { status: 401 }
    );
  }

  const payload = parsed.data;

  // 1. Upsert perfil de usuario
  const { error: profileError } = await supabase.from("users_profile").upsert(
    {
      id: user.id,
      email: user.email ?? null,
      phone: payload.phone ?? null,
      address_line_1: payload.addressLine1 ?? "",
      address_line_2: payload.addressLine2 ?? "",
      city: payload.city ?? "Bogotá D.C.",
    },
    { onConflict: "id" }
  );

  if (profileError) {
    return NextResponse.json(
      { error: "PROFILE_SYNC_FAILED", message: profileError.message },
      { status: 500 }
    );
  }

  // 2. Upsert perfil dietético y vetos médicos
  const { error: dietaryError } = await supabase
    .from("dietary_profiles")
    .upsert(
      {
        user_id: user.id,
        vetoed_allergens: payload.vetoedAllergens,
        protein_affinities: payload.proteinAffinities,
        max_cooking_time: payload.maxCookingTime,
      },
      { onConflict: "user_id" }
    );

  if (dietaryError) {
    return NextResponse.json(
      { error: "DIETARY_SYNC_FAILED", message: dietaryError.message },
      { status: 500 }
    );
  }

  // 3. Obtener o crear suscripción activa/borrador del usuario
  const { data: existingSub } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let subscriptionId = existingSub?.id as string | undefined;

  if (subscriptionId) {
    const { error: subUpdateError } = await supabase
      .from("subscriptions")
      .update({
        people_count: payload.peopleCount,
        meals_per_week: payload.mealsPerWeek,
        base_price_per_portion_cop: BASE_PRICE_PER_PORTION_COP,
        delivery_day: payload.deliveryDay,
        preferred_payment_method: payload.paymentMethod,
      })
      .eq("id", subscriptionId);

    if (subUpdateError) {
      return NextResponse.json(
        { error: "SUBSCRIPTION_SYNC_FAILED", message: subUpdateError.message },
        { status: 500 }
      );
    }
  } else {
    const { data: createdSub, error: subInsertError } = await supabase
      .from("subscriptions")
      .insert({
        user_id: user.id,
        status: "draft",
        people_count: payload.peopleCount,
        meals_per_week: payload.mealsPerWeek,
        base_price_per_portion_cop: BASE_PRICE_PER_PORTION_COP,
        delivery_day: payload.deliveryDay,
        preferred_payment_method: payload.paymentMethod,
      })
      .select("id")
      .single();

    if (subInsertError || !createdSub) {
      return NextResponse.json(
        {
          error: "SUBSCRIPTION_CREATE_FAILED",
          message: subInsertError?.message ?? "No se pudo crear la suscripción.",
        },
        { status: 500 }
      );
    }
    subscriptionId = createdSub.id as string;
  }

  // 4. Upsert caja semanal con totales recalculados autoritativamente en COP
  const { data: boxRow, error: boxError } = await supabase
    .from("weekly_boxes")
    .upsert(
      {
        subscription_id: subscriptionId,
        user_id: user.id,
        week_iso: domainCheck.weekIso,
        is_skipped: false,
        coupon_code: domainCheck.appliedCoupon?.code ?? null,
        discount_percent: domainCheck.appliedCoupon?.discountPercent ?? 0,
        subtotal_cop: domainCheck.pricing.subtotalCOP,
        discount_cop: domainCheck.pricing.discountCOP,
        total_cop: domainCheck.pricing.discountedTotalCOP,
      },
      { onConflict: "subscription_id,week_iso" }
    )
    .select("id")
    .single();

  if (boxError || !boxRow) {
    return NextResponse.json(
      {
        error: "BOX_SYNC_FAILED",
        message: boxError?.message ?? "No se pudo guardar la caja semanal.",
      },
      { status: 500 }
    );
  }

  const boxId = boxRow.id as string;

  // 5. Reemplazar slots de la caja semanal
  const { error: deleteSlotsError } = await supabase
    .from("weekly_box_slots")
    .delete()
    .eq("box_id", boxId);

  if (deleteSlotsError) {
    return NextResponse.json(
      { error: "SLOTS_RESET_FAILED", message: deleteSlotsError.message },
      { status: 500 }
    );
  }

  if (domainCheck.normalizedSlots.length > 0) {
    const { error: insertSlotsError } = await supabase
      .from("weekly_box_slots")
      .insert(
        domainCheck.normalizedSlots.map((slot) => ({
          box_id: boxId,
          user_id: user.id,
          recipe_id: slot.recipeId,
          selected_protein_id: slot.selectedProteinId,
          selected_side_swap_id: slot.selectedSideSwapId,
          extra_cost_cop: slot.extraCostCOP,
        }))
      );

    if (insertSlotsError) {
      return NextResponse.json(
        { error: "SLOTS_INSERT_FAILED", message: insertSlotsError.message },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    userId: user.id,
    subscriptionId,
    boxId,
    weekIso: domainCheck.weekIso,
    appliedCoupon: domainCheck.appliedCoupon,
    pricing: domainCheck.pricing,
    slotsCount: domainCheck.normalizedSlots.length,
  });
}
