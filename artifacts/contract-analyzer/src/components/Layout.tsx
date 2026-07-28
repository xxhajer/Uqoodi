import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  User,
  LogOut,
  ChevronDown,
  Settings,
  Menu,
  X,
  Eye,
} from "lucide-react";
import { useLogout, getGetMeQueryKey, useGetMe } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import AqudiLogo from "./AqudiLogo";
import { useBlindMode } from "@/contexts/BlindModeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface LayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "الرئيسية", ariaLabel: "الرئيسية — لوحة متابعة العقود" },
  { href: "/contracts", label: "سجل العقود", ariaLabel: "سجل العقود — عرض جميع العقود المحللة" },
  { href: "/analyze", label: "تحليل عقد جديد", ariaLabel: "تحليل عقد جديد — رفع وتحليل عقد" },
];

export default function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useGetMe();
  const { isBlindMode, toggleBlindMode, speak } = useBlindMode();

  const { mutate: logout } = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
        toast({ title: "تم تسجيل الخروج بنجاح" });
      },
    },
  });

  // Listen for voice-triggered logout
  React.useEffect(() => {
    const handler = () => logout();
    window.addEventListener("blind-mode:logout", handler);
    return () => window.removeEventListener("blind-mode:logout", handler);
  }, [logout]);

  const initials = user?.username ? user.username.substring(0, 2).toUpperCase() : "م";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-muted">
      {/* ── Top Navbar ─────────────────────────────────────────── */}
      <header
        className="shrink-0 z-20 relative"
        style={{ background: "hsl(215 25% 22%)" }}
        role="banner"
      >
        {/* Main bar */}
        <div className="h-[68px] flex items-center justify-between px-4 md:px-6">
          {/* Right: Logo + desktop nav */}
          <div className="flex items-center gap-6">
            <Link href="/dashboard" aria-label="عقودي — الصفحة الرئيسية" className="cursor-pointer">
              <AqudiLogo />
            </Link>
            <nav className="hidden md:flex items-center gap-6" aria-label="التنقل الرئيسي">
              {navItems.map((item) => {
                const isActive =
                  location === item.href ||
                  (item.href !== "/dashboard" && location.startsWith(item.href));
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      className="relative flex items-center py-4 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 rounded"
                      style={{ color: isActive ? "#fff" : "rgba(255,255,255,0.65)" }}
                      role="link"
                      aria-label={item.ariaLabel}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {item.label}
                      {isActive && (
                        <span
                          className="absolute bottom-0 left-0 right-0 h-0.5"
                          style={{ background: "hsl(43 72% 55%)" }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Left: Blind mode button + User dropdown + hamburger */}
          <div className="flex items-center gap-2">
            {/* ── Blind Mode Toggle ── */}
            <button
              onClick={() => {
                toggleBlindMode();
              }}
              aria-label={isBlindMode ? "إيقاف وضع إمكانية الوصول للمكفوفين" : "تفعيل وضع إمكانية الوصول للمكفوفين"}
              aria-pressed={isBlindMode}
              title={isBlindMode ? "إيقاف وضع المكفوفين (K)" : "تفعيل وضع المكفوفين (K)"}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
              style={
                isBlindMode
                  ? {
                      background: "hsl(43 72% 45%)",
                      color: "#1a1a1a",
                      boxShadow: "0 0 0 2px hsl(43 72% 65%)",
                    }
                  : {
                      background: "rgba(255,255,255,0.08)",
                      color: "rgba(255,255,255,0.75)",
                      border: "1px solid rgba(255,255,255,0.15)",
                    }
              }
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isBlindMode ? "وضع المكفوفين: شغال" : "وضع المكفوفين"}
              </span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="flex items-center gap-2 hover:bg-white/10 p-1.5 pl-3 rounded-md transition-colors outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-yellow-400"
                  aria-label={`القائمة الشخصية للمستخدم ${user?.username || "المستخدم"}`}
                >
                  <div
                    className="h-8 w-8 rounded flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: "hsl(215 25% 14%)", color: "hsl(43 72% 65%)" }}
                    aria-hidden="true"
                  >
                    {initials}
                  </div>
                  <div className="hidden md:flex flex-col text-right leading-tight items-start justify-center">
                    <span className="text-sm font-semibold" style={{ color: "#fff" }}>
                      {user?.username || "المستخدم"}
                    </span>
                  </div>
                  <ChevronDown className="h-4 w-4 mr-1" style={{ color: "rgba(255,255,255,0.65)" }} aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium">{user?.username || "المستخدم"}</p>
                  <p className="text-xs text-muted-foreground">{user?.email || "لا يوجد بريد إلكتروني"}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile" className="flex w-full items-center cursor-pointer">
                    <User className="mr-2 h-4 w-4 ml-2" aria-hidden="true" />
                    <span>الملف الشخصي</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer flex items-center">
                  <Settings className="mr-2 h-4 w-4 ml-2" aria-hidden="true" />
                  <span>الإعدادات</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => logout()}
                  className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer flex items-center"
                >
                  <LogOut className="mr-2 h-4 w-4 ml-2" aria-hidden="true" />
                  <span>تسجيل الخروج</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Hamburger — mobile only */}
            <button
              className="md:hidden flex items-center justify-center h-9 w-9 rounded-md hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-yellow-400"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" style={{ color: "rgba(255,255,255,0.85)" }} aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" style={{ color: "rgba(255,255,255,0.85)" }} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile nav dropdown */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav"
            className="md:hidden border-t border-white/10 px-4 py-2"
            aria-label="القائمة المحمولة"
          >
            {navItems.map((item) => {
              const isActive =
                location === item.href ||
                (item.href !== "/dashboard" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center py-3 px-2 text-sm font-medium rounded-md transition-colors cursor-pointer"
                    aria-label={item.ariaLabel}
                    aria-current={isActive ? "page" : undefined}
                    style={{
                      color: isActive ? "#fff" : "rgba(255,255,255,0.7)",
                      background: isActive ? "rgba(255,255,255,0.08)" : "transparent",
                      borderRight: isActive ? "3px solid hsl(43 72% 55%)" : "3px solid transparent",
                    }}
                  >
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      {/* ── Main Content ────────────────────────────────────────────── */}
      <main
        id="main-content"
        className="flex-1 overflow-y-auto page-fade"
        role="main"
        aria-label="المحتوى الرئيسي"
        tabIndex={-1}
      >
        <div className="h-full">{children}</div>
      </main>
    </div>
  );
}
