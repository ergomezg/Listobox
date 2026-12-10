"use client";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ListoBoxState } from "@/types/listobox";

export interface SanitizedGuestClaimBody {
  peopleCount: ListoBoxState["peopleCount"];
  mealsPerWeek: ListoBoxState["mealsPerWeek"];
  vetoedAllergens: ListoBoxState["vetoedAllergens"];
  proteinAffinities: ListoBoxState["proteinAffinities"];
  maxCookingTime: ListoBoxState["maxCookingTime"];
  selectedSlots: {
    recipeId: string;
    selectedProteinId: string;
    selectedSideSwapId: string;
  }[];
  couponCode: string | null;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  deliveryDay: ListoBoxState["checkoutForm"]["deliveryDay"];
  paymentMethod: ListoBoxState["checkoutForm"]["paymentMethod"];
}

/**
 * Construye un payload sanitizado para POST /api/guest/claim.
 * Garantiza PCI-DSS Scope Zero: jamás incluye cardNumberMasked ni cardCvc.
 */
export function buildGuestClaimPayload(
  state: ListoBoxState
): SanitizedGuestClaimBody {
  return {
    peopleCount: state.peopleCount,
    mealsPerWeek: state.mealsPerWeek,
    vetoedAllergens: state.vetoedAllergens,
    proteinAffinities: state.proteinAffinities,
    maxCookingTime: state.maxCookingTime,
    selectedSlots: state.selectedSlots.map((slot) => ({
      recipeId: slot.recipeId,
      selectedProteinId: slot.selectedProteinId,
      selectedSideSwapId: slot.selectedSideSwapId,
    })),
    couponCode: state.appliedCoupon?.code ?? null,
    phone: state.userPhone,
    addressLine1: state.checkoutForm.addressLine1,
    addressLine2: state.checkoutForm.addressLine2,
    city: state.checkoutForm.city,
    deliveryDay: state.checkoutForm.deliveryDay,
    paymentMethod: state.checkoutForm.paymentMethod,
  };
}

export async function startGoogleOAuthIfConfigured(): Promise<boolean> {
  if (!isSupabaseConfigured() || typeof window === "undefined") {
    return false;
  }

  try {
    const { getSupabaseBrowserClient } = await import("@/lib/supabase/client");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return false;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/`,
      },
    });
    return !error;
  } catch {
    return false;
  }
}

export async function syncGuestClaimToCloud(
  state: ListoBoxState
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const res = await fetch("/api/guest/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildGuestClaimPayload(state)),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncBoxToCloud(state: ListoBoxState): Promise<boolean> {
  if (!isSupabaseConfigured() || !state.isAuthenticated) return false;

  try {
    const res = await fetch("/api/box", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        peopleCount: state.peopleCount,
        mealsPerWeek: state.mealsPerWeek,
        vetoedAllergens: state.vetoedAllergens,
        selectedSlots: state.selectedSlots.map((slot) => ({
          recipeId: slot.recipeId,
          selectedProteinId: slot.selectedProteinId,
          selectedSideSwapId: slot.selectedSideSwapId,
        })),
        couponCode: state.appliedCoupon?.code ?? null,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncProfileToCloud(
  state: ListoBoxState
): Promise<boolean> {
  if (!isSupabaseConfigured() || !state.isAuthenticated) return false;

  try {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: state.userPhone,
        addressLine1: state.checkoutForm.addressLine1,
        addressLine2: state.checkoutForm.addressLine2,
        city: state.checkoutForm.city,
        vetoedAllergens: state.vetoedAllergens,
        proteinAffinities: state.proteinAffinities,
        maxCookingTime: state.maxCookingTime,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncSkipWeekToCloud(
  isSkipped: boolean,
  isAuthenticated: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured() || !isAuthenticated) return false;

  try {
    const res = await fetch("/api/subscription/skip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSkipped }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
