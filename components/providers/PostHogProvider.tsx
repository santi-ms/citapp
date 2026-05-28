"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { initPostHog, identifyUser } from "@/lib/analytics";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();

  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    if (session?.user) {
      const user = session.user as { id?: string; role?: string; email?: string };
      if (user.id) {
        identifyUser(user.id, {
          email: user.email,
          role: user.role,
        });
      }
    }
  }, [session]);

  return <>{children}</>;
}
