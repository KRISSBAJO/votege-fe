"use client";

import Link from "next/link";
import Image from "next/image";

import { useOptionalSession } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  const session = useOptionalSession();

  return (
    <header className="sticky top-0 z-40 border-b border-black/6 bg-white/74 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
         <Image
            src="/images/logo.png"
            alt="Votege logo"
            width={32}
            height={32}
            className="rounded-full"
          />
          <div>
            <div className="font-display text-lg font-bold tracking-[-0.05em] text-slate-950">
              Votege
            </div>
            <div className="text-sm text-slate-500">
              Competition infrastructure
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/competitions" className="transition hover:text-[#5F673D]">
            Competitions
          </Link>
          <Link href="/dashboard" className="transition hover:text-[#5F673D]">
            Dashboard
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {session.isAuthenticated ? (
            <Link href="/dashboard">
              <Button>Open workspace</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button>Create account</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
