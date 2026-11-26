"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { liveQuery } from "dexie";
import type { User } from "@supabase/supabase-js";
import { db, deleteLocalExam } from "@/lib/local/db";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { clearSignedOutAccountCache, synchronizeCloudData } from "@/lib/supabase/sync";

type AuthContextValue = {
  configured: boolean;
  user: User | null;
  loading: boolean;
  syncing: boolean;
  syncError: string | null;
  lastSyncedAt: Date | null;
  signInWithGoogle: (next?: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  deleteExam: (examId: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(client));
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const syncingRef = useRef(false);
  const queuedRef = useRef(false);
  const userRef = useRef<User | null>(null);

  const syncNow = useCallback(async () => {
    if (!client || !userRef.current) return;
    if (syncingRef.current) { queuedRef.current = true; return; }
    syncingRef.current = true;
    setSyncing(true);
    setSyncError(null);
    try {
      do {
        queuedRef.current = false;
        const activeUser = userRef.current;
        if (!activeUser) break;
        await synchronizeCloudData(client, activeUser.id);
        setLastSyncedAt(new Date());
      } while (queuedRef.current);
    } catch (error) {
      setSyncError(error instanceof Error ? error.message : "Cloud sync failed.");
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [client]);

  useEffect(() => {
    if (!client) return;
    let previousUserId: string | null = null;
    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      if (event === "SIGNED_OUT" && previousUserId) void clearSignedOutAccountCache(previousUserId);
      previousUserId = nextUser?.id ?? previousUserId;
      userRef.current = nextUser;
      setUser(nextUser);
      setLoading(false);
      if (nextUser) window.setTimeout(() => void syncNow(), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [client, syncNow]);

  useEffect(() => {
    if (!client || !user) return;
    let initial = true;
    let timer: number | undefined;
    const subscription = liveQuery(async () => ({
      exams: await db.exams.toArray(),
      attempts: await db.attempts.toArray(),
    })).subscribe({ next: () => {
      if (initial) { initial = false; return; }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void syncNow(), 1200);
    }});
    return () => { subscription.unsubscribe(); window.clearTimeout(timer); };
  }, [client, syncNow, user]);

  async function signInWithGoogle(next = "/dashboard") {
    if (!client) throw new Error("Supabase is not configured.");
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", next.startsWith("/") ? next : "/dashboard");
    const { error } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (error) throw error;
  }

  async function signOut() {
    if (!client) return;
    await client.auth.signOut();
  }

  async function deleteExam(examId: string) {
    const activeUser = userRef.current;
    if (client && activeUser) {
      const { error: storageError } = await client.storage.from("exam-pdfs").remove([`${activeUser.id}/${examId}.pdf`]);
      if (storageError) throw storageError;
      const { error } = await client.from("exams").delete().eq("id", examId);
      if (error) throw error;
    }
    await deleteLocalExam(examId);
  }

  return <AuthContext.Provider value={{ configured: isSupabaseConfigured, user, loading, syncing, syncError, lastSyncedAt, signInWithGoogle, signOut, syncNow, deleteExam }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
