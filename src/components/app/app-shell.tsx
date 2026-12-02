"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Building2,
  Settings,
  LogOut,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/invoices", label: "Invoices", icon: FileText },
  { href: "/app/invoices/new", label: "Create invoice", icon: PlusCircle },
  { href: "/app/business", label: "Business profile", icon: Building2 },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const name = (session?.user?.name as string) || (session?.user?.email as string) || "User";
  const email = (session?.user?.email as string) || "";
  const plan = (session?.user as { plan?: string })?.plan || "free";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex w-60 flex-col border-r border-border/60 bg-sidebar/50 backdrop-blur-sm">
        <div className="h-16 flex items-center px-5 border-b border-border/40">
          <Link href="/" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
              <Sparkles className="size-4 text-primary" />
            </div>
            <span className="font-semibold text-foreground">PromptToInvoice</span>
          </Link>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border/40 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            <ExternalLink className="size-4" /> Back to site
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 border-b border-border/40 bg-background/80 backdrop-blur-md flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            {/* Mobile nav */}
            <MobileNav pathname={pathname} />
            <div className="md:hidden flex items-center gap-2">
              <div className="size-7 rounded-lg bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
                <Sparkles className="size-3.5 text-primary" />
              </div>
              <span className="font-semibold text-foreground">PromptToInvoice</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-sm font-medium text-foreground">{name}</span>
              <span className="text-xs text-muted-foreground capitalize">{plan} plan</span>
            </div>
            <Avatar className="size-8 ring-1 ring-border">
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">{initials}</AvatarFallback>
            </Avatar>
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  return (
    <div className="md:hidden">
      <details className="group relative">
        <summary className="size-9 rounded-md flex items-center justify-center cursor-pointer list-none [&::-webkit-details-marker]:hidden border border-border bg-card">
          <FileText className="size-4" />
        </summary>
        <div className="absolute left-0 top-11 w-56 rounded-md border border-border bg-popover shadow-lg p-2 z-50">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                  active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
          <Link href="/" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted mt-1 border-t border-border pt-3">
            <ExternalLink className="size-4" /> Back to site
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/5"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      </details>
    </div>
  );
}
