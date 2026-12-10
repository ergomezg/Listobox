import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  findUnsafeRecipeIds,
  updateProfilePayloadSchema,
} from "@/lib/domain/validation";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase no está configurado en este entorno. Usa el perfil local.",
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
        message: "Debes iniciar sesión para consultar tu perfil.",
      },
      { status: 401 }
    );
  }

  const [{ data: profile }, { data: dietary }] = await Promise.all([
    supabase.from("users_profile").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("dietary_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    ok: true,
    profile: profile ?? null,
    dietary: dietary ?? null,
  });
}

export async function PATCH(request: Request) {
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

  const parsed = updateProfilePayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Datos de perfil o alérgenos inválidos.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Supabase no está configurado en este entorno. Perfil validado localmente.",
        validatedProfile: parsed.data,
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
        message: "Debes iniciar sesión para actualizar tu perfil.",
      },
      { status: 401 }
    );
  }

  const data = parsed.data;

  const hasIdentityUpdate =
    data.fullName !== undefined ||
    data.phone !== undefined ||
    data.addressLine1 !== undefined ||
    data.addressLine2 !== undefined ||
    data.city !== undefined;

  if (hasIdentityUpdate) {
    const { error: profileErr } = await supabase.from("users_profile").upsert(
      {
        id: user.id,
        email: user.email ?? null,
        ...(data.fullName !== undefined ? { full_name: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.addressLine1 !== undefined
          ? { address_line_1: data.addressLine1 }
          : {}),
        ...(data.addressLine2 !== undefined
          ? { address_line_2: data.addressLine2 }
          : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
      },
      { onConflict: "id" }
    );

    if (profileErr) {
      return NextResponse.json(
        { error: "PROFILE_UPDATE_FAILED", message: profileErr.message },
        { status: 500 }
      );
    }
  }

  let purgedRecipeIds: string[] = [];

  const hasDietaryUpdate =
    data.vetoedAllergens !== undefined ||
    data.proteinAffinities !== undefined ||
    data.maxCookingTime !== undefined;

  if (hasDietaryUpdate) {
    const { error: dietaryErr } = await supabase
      .from("dietary_profiles")
      .upsert(
        {
          user_id: user.id,
          ...(data.vetoedAllergens !== undefined
            ? { vetoed_allergens: data.vetoedAllergens }
            : {}),
          ...(data.proteinAffinities !== undefined
            ? { protein_affinities: data.proteinAffinities }
            : {}),
          ...(data.maxCookingTime !== undefined
            ? { max_cooking_time: data.maxCookingTime }
            : {}),
        },
        { onConflict: "user_id" }
      );

    if (dietaryErr) {
      return NextResponse.json(
        { error: "DIETARY_UPDATE_FAILED", message: dietaryErr.message },
        { status: 500 }
      );
    }

    // Seguridad Vital: purgar síncronamente slots existentes que contengan un alérgeno recién vetado
    if (data.vetoedAllergens && data.vetoedAllergens.length > 0) {
      const { data: userSlots } = await supabase
        .from("weekly_box_slots")
        .select("id, recipe_id")
        .eq("user_id", user.id);

      const recipeIds = (userSlots ?? []).map(
        (row) => row.recipe_id as string
      );
      purgedRecipeIds = findUnsafeRecipeIds(recipeIds, data.vetoedAllergens);

      if (purgedRecipeIds.length > 0) {
        await supabase
          .from("weekly_box_slots")
          .delete()
          .eq("user_id", user.id)
          .in("recipe_id", purgedRecipeIds);
      }
    }
  }

  return NextResponse.json({
    ok: true,
    purgedRecipeIds,
  });
}
