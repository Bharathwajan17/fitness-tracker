"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { ThemeToggle } from "@/components/theme-toggle";

const nav = [
  { href: "/dashboard", label: "Home" },
  { href: "/workouts", label: "Workouts" },
  { href: "/nutrition", label: "Nutrition" },
  { href: "/progress", label: "Progress" },
  { href: "/coach", label: "Coach" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="hidden w-56 shrink-0 border-r border-zinc-200 bg-white/80 p-4 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80 md:block">
        <div className="mb-8 flex items-center justify-between gap-2">
          <Link href="/dashboard" className="font-semibold tracking-tight">
            <span className="text-brand-600 dark:text-brand-400">Fit</span>
            <span className="text-zinc-800 dark:text-zinc-100">Form</span>
          </Link>
          <ThemeToggle />
        </div>
        <nav className="flex flex-col gap-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition",
                pathname === item.href
                  ? "bg-brand-600 text-white dark:bg-brand-500"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/80 md:hidden">
          <Link href="/dashboard" className="font-semibold">
            FitForm
          </Link>
          <ThemeToggle />
        </header>

        <main className="flex-1 px-4 py-6 pb-24 md:px-8 md:pb-8">{children}</main>

        <nav className="fixed bottom-0 left-0 right-0 z-40 flex gap-1 overflow-x-auto border-t border-zinc-200 bg-white/95 px-2 py-2 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-[4.25rem] shrink-0 flex-col items-center rounded-md py-1 text-[10px] font-medium",
                pathname === item.href
                  ? "text-brand-600 dark:text-brand-400"
                  : "text-zinc-500"
              )}
            >
              <span className="text-lg leading-none">
                {item.label === "Home"
                  ? "⌂"
                  : item.label === "Workouts"
                    ? "◆"
                    : item.label === "Nutrition"
                      ? "◎"
                      : item.label === "Progress"
                        ? "▣"
                        : item.label === "Coach"
                          ? "✦"
                          : "⚙"}
              </span>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
