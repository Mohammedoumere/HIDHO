"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { createClient } from "@/utils/supabase/client";

export interface HidhoUserProfile {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  appRole: "user" | "admin";
  isActive: boolean;
}

export function useAuthProfile(options: { redirectIfUnauthenticated?: boolean } = {}) {
  const { redirectIfUnauthenticated = false } = options;
  const router = useRouter();
  const [profile, setProfile] = useState<HidhoUserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(
    async (showLoader = true) => {
      if (showLoader) {
        setLoading(true);
      }
      try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setProfile(null);
        setAccessToken(null);
        if (redirectIfUnauthenticated) {
          router.replace("/login");
        }
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token ?? null;
      setAccessToken(token);

      if (token) {
        try {
          const backendProfile = await apiFetch<HidhoUserProfile>(
            "/users/profile",
            { accessToken: token },
          );
          setProfile(backendProfile);
          return;
        } catch {
          // Fallback to Supabase user/profile if backend API is offline
        }
      }

      const { data: row } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const metadata = user.user_metadata ?? {};
      setProfile({
        id: user.id,
        email: user.email ?? null,
        displayName:
          row?.display_name ??
          (typeof metadata.display_name === "string"
            ? metadata.display_name
            : user.email?.split("@")[0] ?? "HIDHO User"),
        avatarUrl:
          row?.avatar_url ??
          (typeof metadata.avatar_url === "string" ? metadata.avatar_url : null),
        appRole: row?.app_role === "admin" ? "admin" : "user",
        isActive: row?.is_active ?? true,
      });
    } finally {
      setLoading(false);
    }
  }, [redirectIfUnauthenticated, router]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProfile(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }, [router]);

  return {
    profile,
    accessToken,
    loading,
    refreshProfile: loadProfile,
    signOut,
  };
}
