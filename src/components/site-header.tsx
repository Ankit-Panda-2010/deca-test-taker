"use client";

import Link from "next/link";
import { BarChart3, BookOpen, Check, CircleUserRound, Cloud, CloudOff, LoaderCircle, LogIn, Settings, Upload } from "lucide-react";
import { useAuth } from "./auth-provider";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { Button } from "./ui/button";

export function SiteHeader() {
  const { configured, user, loading, syncing, signOut } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Brand />
        <nav className="hidden items-center gap-1 md:flex">
            <Button asChild variant="ghost" size="sm"><Link href="/dashboard"><BarChart3 className="size-4" />Dashboard</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link href="/library"><BookOpen className="size-4" />Library</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link href="/statistics"><BarChart3 className="size-4" />Statistics</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link href="/upload"><Upload className="size-4" />Upload</Link></Button>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!loading && <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold sm:flex ${user ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{syncing ? <LoaderCircle className="size-3.5 animate-spin" /> : user ? <Check className="size-3.5" /> : configured ? <Cloud className="size-3.5" /> : <CloudOff className="size-3.5" />}{user ? (syncing ? "Syncing" : "Cloud saved") : "Local only"}</span>}
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon"><Link href="/settings" aria-label="Local settings"><Settings className="size-4" /></Link></Button>
          {user ? <Button variant="ghost" size="sm" onClick={() => void signOut()}><CircleUserRound className="size-4" /><span className="hidden lg:inline">Sign out</span></Button> : <Button asChild size="sm"><Link href="/login"><LogIn className="size-4" />Sign in</Link></Button>}
        </div>
      </div>
    </header>
  );
}
