"use client";

import { useCallback, useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ApiError } from "@/lib/api-client";
import { usersApi, type CreateUserInput, type UpdateUserInput, type User } from "@/api/users";

export function useCurrentUser() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!ready || !authenticated) { setUser(null); setLoading(false); return null; }
    setLoading(true); setError(null);
    try { const token = await getAccessToken(); if (!token) throw new Error("Privy access token unavailable"); const current = await usersApi.getMe(token); setUser(current); return current; }
    catch (cause) { setUser(null); setError(cause instanceof Error ? cause : new Error("Could not load profile")); return null; }
    finally { setLoading(false); }
  }, [authenticated, getAccessToken, ready]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const handleUserUpdated = () => { void refresh(); };
    window.addEventListener("worth:user-updated", handleUserUpdated);
    return () => window.removeEventListener("worth:user-updated", handleUserUpdated);
  }, [refresh]);
  return { user, loading, error, profileMissing: error instanceof ApiError && error.status === 404, refresh };
}

function useUserMutation<T>(action: (token: string, input: T) => Promise<User>) {
  const { getAccessToken } = usePrivy();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const mutateAsync = useCallback(async (input: T) => {
    setIsPending(true); setError(null);
    try { const token = await getAccessToken(); if (!token) throw new Error("Privy access token unavailable"); return await action(token, input); }
    catch (cause) { const next = cause instanceof Error ? cause : new Error("Request failed"); setError(next); throw next; }
    finally { setIsPending(false); }
  }, [action, getAccessToken]);
  return { mutateAsync, isPending, error };
}

export function useCreateUser() { return useUserMutation<CreateUserInput>((token, input) => usersApi.create(input, token)); }
export function useUpdateUser() { return useUserMutation<UpdateUserInput>((token, input) => usersApi.update(input, token)); }
