"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { track } from "@/lib/analytics";

function getDashboardByRole(role?: string) {
  switch (role) {
    case "SUPER_ADMIN": return "/super-admin/dashboard";
    case "BUSINESS_OWNER":
    case "STAFF": return "/admin/dashboard";
    case "USER": return "/dashboard";
    default: return "/login";
  }
}

function getSafeCallbackUrl(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "";
}

function PostLoginRedirect() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from");
  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      router.replace("/login");
      return;
    }

    const role = (session.user as { role?: string })?.role;
    const businessId = (session.user as { businessId?: string | null })?.businessId;
    const isNewUser = (session.user as { isNewUser?: boolean })?.isNewUser;

    if (isNewUser) {
      track("signup_completed", { method: "google", role: role ?? "USER" });
    } else {
      track("login_completed", { method: "google", role: role ?? "unknown" });
    }

    // Nuevo usuario desde registro-negocio → upgrade a BUSINESS_OWNER y onboarding
    if (isNewUser && from === "registro-negocio") {
      fetch("/api/onboarding/upgrade-role", { method: "POST" })
        .then(() => update())
        .then(() => { window.location.href = callbackUrl ? `/onboarding/negocio?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/onboarding/negocio"; })
        .catch(() => { window.location.href = callbackUrl ? `/onboarding/negocio?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/onboarding/negocio"; });
      return;
    }

    // BUSINESS_OWNER sin negocio → onboarding
    if (role === "BUSINESS_OWNER" && !businessId) {
      router.replace(callbackUrl ? `/onboarding/negocio?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/onboarding/negocio");
      return;
    }

    router.replace(callbackUrl || getDashboardByRole(role));
  }, [session, status, router, from, callbackUrl, update]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

export default function PostLoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    }>
      <PostLoginRedirect />
    </Suspense>
  );
}
