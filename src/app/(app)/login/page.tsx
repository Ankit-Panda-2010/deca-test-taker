"use client";

import { useSearchParams } from "next/navigation";
import { Cloud, Database, LoaderCircle, ShieldCheck } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function GoogleMark() {
  return <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.87h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.35Z"/><path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.42l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.39 13.9A6.02 6.02 0 0 1 6.07 12c0-.66.11-1.3.32-1.9V7.51H3.04A10 10 0 0 0 2 12c0 1.61.39 3.14 1.04 4.49l3.35-2.59Z"/><path fill="#EA4335" d="M12 5.97c1.47 0 2.79.51 3.83 1.5l2.87-2.88C16.97 2.98 14.7 2 12 2a10 10 0 0 0-8.96 5.51l3.35 2.59C7.18 7.73 9.39 5.97 12 5.97Z"/></svg>;
}

function LoginContent() {
  const { configured, user, loading, signInWithGoogle } = useAuth();
  const params = useSearchParams();
  const [signingIn, setSigningIn] = useState(false);
  const next = params.get("next") ?? "/dashboard";
  async function signIn() {
    setSigningIn(true);
    try { await signInWithGoogle(next); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Google sign-in could not start."); setSigningIn(false); }
  }
  return <div className="mx-auto max-w-xl py-10"><div className="text-center"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Cloud className="size-7" /></span><h1 className="mt-5 text-3xl font-bold tracking-tight">Your prep, on every device.</h1><p className="mt-3 text-muted-foreground">Sign in with Google to privately back up exams, attempts, answer reviews, and performance-indicator history.</p></div><Card className="mt-8"><CardContent className="p-6">{params.get("error") && <p className="mb-4 rounded-xl border border-red-500/20 bg-red-500/8 p-3 text-sm text-red-700 dark:text-red-300">Google sign-in did not finish. Check the Supabase redirect settings and try again.</p>}{loading ? <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Checking your session…</div> : user ? <div className="text-center"><ShieldCheck className="mx-auto size-7 text-emerald-600" /><p className="mt-3 font-semibold">Signed in as {user.email}</p><Button asChild className="mt-5"><a href={next}>Continue</a></Button></div> : <><Button className="w-full" size="lg" variant="outline" onClick={signIn} disabled={!configured || signingIn}>{signingIn ? <LoaderCircle className="size-5 animate-spin" /> : <GoogleMark />}{signingIn ? "Opening Google…" : "Continue with Google"}</Button>{!configured && <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/8 p-4 text-sm"><p className="font-semibold">Supabase setup is required</p><p className="mt-1 text-muted-foreground">Add the public project URL and publishable key described in <code>.env.example</code>, then apply the included migration.</p></div>}</>}</CardContent></Card><div className="mt-6 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border bg-card p-4 text-sm"><ShieldCheck className="size-5 text-primary" /><p className="mt-2 font-medium">Private by default</p><p className="mt-1 text-muted-foreground">Row-level security limits every record and PDF to its owner.</p></div><div className="rounded-xl border bg-card p-4 text-sm"><Database className="size-5 text-primary" /><p className="mt-2 font-medium">Local-first</p><p className="mt-1 text-muted-foreground">Tests still work in this browser and sync when your account is available.</p></div></div></div>;
}

export default function LoginPage() {
  return <Suspense fallback={<div className="py-20 text-center text-sm text-muted-foreground">Loading sign in…</div>}><LoginContent /></Suspense>;
}
