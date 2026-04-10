/**
 * AppLayout – clean professional navbar.
 * Preserves all original navigation logic, logout, and user display.
 * Scroll-aware subtle shadow, mobile menu, Command Palette.
 */
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutDashboard, PlusCircle, BookOpen, LogOut, Menu, X, Command } from "lucide-react";
import CommandPalette from "../components/ui/CommandPalette";
import NotificationBell from "../components/dashboard/NotificationBell";

function AppLayout() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  /* Track scroll to add shadow on navbar */
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* Close mobile menu on route change */
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const baseNav = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/application/start", label: "New Application", icon: PlusCircle, roles: ["user"] },
    { to: "/onboarding", label: "Onboarding", icon: BookOpen, roles: ["user"] },
  ];

  const nav = baseNav.filter(item => !item.roles || item.roles.includes(user?.role || "user"));

  return (
    <div className="relative min-h-screen">
      <CommandPalette />

      {/* ── Sticky Navbar ──────────────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-30 bg-surface transition-all duration-300 ${
          scrolled
            ? "border-b border-border shadow-card"
            : "border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
          {/* Logo */}
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-wide"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600 text-xs font-black text-white">
              P
            </span>
            <span className="text-text-primary">
              Pass<span className="text-primary-600">Flow</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-primary-50 text-primary-700"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}

            {/* Cmd+K hint */}
            <button
              type="button"
              onClick={() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
              className="ml-2 flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 text-xs text-text-muted transition hover:border-border-muted hover:text-text-secondary"
              aria-label="Open command palette"
            >
              <Command size={12} />
              <span>K</span>
            </button>
          </nav>

          {/* User + Logout (Desktop) */}
          <div className="hidden items-center gap-3 md:flex">
            <NotificationBell />
            <div className="text-right">
              <p className="text-sm font-semibold text-text-primary">{user?.name}</p>
              <p className="text-[11px] text-text-secondary">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              aria-label="Log out"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className="flex items-center justify-center rounded-lg p-2 text-text-secondary hover:text-text-primary md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* ── Mobile Nav Drawer ────────────────────────────────────────── */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                height: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
                opacity: { duration: 0.15 },
              }}
              style={{ overflow: "hidden" }}
              className="border-t border-border md:hidden"
            >
              <div className="space-y-1 px-4 py-3 bg-surface">
                {nav.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                        active
                          ? "bg-primary-50 text-primary-700"
                          : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                      }`}
                    >
                      <Icon size={16} />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
                  <div>
                    <p className="text-sm font-semibold text-text-primary">{user?.name}</p>
                    <p className="text-[11px] text-text-secondary">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text-secondary hover:border-red-200 hover:text-red-600"
                  >
                    <LogOut size={14} />
                    Logout
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Main Content ───────────────────────────────────────────────── */}
      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

export default AppLayout;
