"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, Cloud, CloudOff, HardDrive, LoaderCircle, LogOut, RefreshCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { clearLocalData, db } from "@/lib/local/db";

export default function SettingsPage() {
  const { configured, user, syncing, syncError, lastSyncedAt, signInWithGoogle, signOut, syncNow } = useAuth();
  const stats = useLiveQuery(async () => { const exams = await db.exams.toArray(); return { exams: exams.length, attempts: await db.attempts.count(), bytes: exams.reduce((sum, exam) => sum + exam.fileSize, 0) }; }, []);
  async function clear() {
    if (!confirm("Delete every unsigned local exam, PDF, and attempt from this browser? This cannot be undone.")) return;
    await clearLocalData();
    toast.success("Local DECA Prep data cleared");
  }
  return <div className="max-w-2xl"><p className="text-sm font-semibold text-primary">Account and storage</p><h1 className="mt-1 text-3xl font-bold tracking-tight">Settings</h1>
    <Card className="mt-6"><CardHeader><CardTitle className="flex items-center gap-2"><Cloud className="size-5" />Cloud account</CardTitle></CardHeader><CardContent>{user ? <div><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-emerald-500/10 text-emerald-700"><CheckCircle2 className="size-5" /></span><div><p className="font-medium">{user.user_metadata.full_name ?? user.email}</p><p className="text-sm text-muted-foreground">{syncing ? "Syncing your tests…" : lastSyncedAt ? `Synced ${lastSyncedAt.toLocaleTimeString()}` : "Signed in"}</p></div></div>{syncError && <p className="mt-4 rounded-xl border border-red-500/20 bg-red-500/8 p-3 text-sm text-red-700 dark:text-red-300">{syncError}</p>}<div className="mt-5 flex flex-wrap gap-2"><Button variant="outline" onClick={() => void syncNow()} disabled={syncing}>{syncing ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCcw className="size-4" />}Sync now</Button><Button variant="ghost" onClick={() => void signOut()}><LogOut className="size-4" />Sign out</Button></div><p className="mt-4 text-xs leading-5 text-muted-foreground">Signing out removes this account’s cached exams from this browser. Your Supabase copy remains private and will return when you sign in again.</p></div> : <div><div className="flex items-start gap-3"><CloudOff className="mt-0.5 size-5 text-muted-foreground"/><div><p className="font-medium">Not signed in</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Your work is saved only in this browser. Google sign-in adds private backup and cross-device statistics.</p></div></div><Button className="mt-5" onClick={() => void signInWithGoogle("/settings")} disabled={!configured}>Continue with Google</Button>{!configured && <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">Add the Supabase environment variables and run the included migration to enable accounts.</p>}</div>}</CardContent></Card>
    <Card className="mt-6"><CardHeader><CardTitle className="flex items-center gap-2"><HardDrive className="size-5" />This device</CardTitle></CardHeader><CardContent className="space-y-5"><p className="text-sm leading-6 text-muted-foreground">The local database keeps the app fast and usable between syncs. Signed-in data is also backed up to Supabase.</p><div className="grid grid-cols-3 gap-3 text-center"><div className="rounded-xl bg-muted p-4"><p className="text-2xl font-bold">{stats?.exams ?? 0}</p><p className="text-xs text-muted-foreground">Exams</p></div><div className="rounded-xl bg-muted p-4"><p className="text-2xl font-bold">{stats?.attempts ?? 0}</p><p className="text-xs text-muted-foreground">Attempts</p></div><div className="rounded-xl bg-muted p-4"><p className="text-2xl font-bold">{stats?.bytes ? `${(stats.bytes/1024/1024).toFixed(1)}` : "0"}</p><p className="text-xs text-muted-foreground">MB cached</p></div></div>{!user && <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4"><p className="font-medium">Danger zone</p><p className="mt-1 text-sm text-muted-foreground">Unsigned local data has no cloud backup. Clearing it cannot be undone.</p><Button className="mt-4" variant="destructive" onClick={clear}><Trash2 className="size-4" />Clear all local data</Button></div>}</CardContent></Card>
  </div>;
}
