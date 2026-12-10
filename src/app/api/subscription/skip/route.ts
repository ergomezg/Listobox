import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCurrentIsoWeek,
  skipWeekPayloadSchema,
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

  const parsed = skipWeekPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Parámetros de pausa semanal inválidos.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const weekIso = parsed.data.weekIso ?? getCurrentIsoWeek();
  const isSkipped = parsed.data.isSkipped;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase no está configurado en este entorno. Pausa semanal validada localmente.",
        weekIso,
        isSkipped,
        weekCostCOP: isSkipped ? 0 : null,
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
        message: "Debes iniciar sesión para pausar o reactivar tu entrega.",
      },
      { status: 401 }
    );
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) {
    return NextResponse.json(
      {
        error: "SUBSCRIPTION_NOT_FOUND",
        message: "No se encontró una suscripción activa para este usuario.",
      },
      { status: 404 }
    );
  }

  const updatePayload: { is_skipped: boolean; total_cop?: number } = {
    is_skipped: isSkipped,
  };
  if (isSkipped) {
    updatePayload.total_cop = 0;
  }

  const { data: updatedBox, error: boxErr } = await supabase
    .from("weekly_boxes")
    .upsert(
      {
        subscription_id: subscription.id,
        user_id: user.id,
        week_iso: weekIso,
        ...updatePayload,
      },
      { onConflict: "subscription_id,week_iso" }
    )
    .select("id, week_iso, is_skipped, total_cop")
    .single();

  if (boxErr || !updatedBox) {
    return NextResponse.json(
      {
        error: "SKIP_WEEK_FAILED",
        message: boxErr?.message ?? "No se pudo actualizar la pausa semanal.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    boxId: updatedBox.id,
    weekIso: updatedBox.week_iso,
    isSkipped: updatedBox.is_skipped,
    weekCostCOP: updatedBox.is_skipped ? 0 : updatedBox.total_cop,
  });
}
