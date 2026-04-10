/**
 * CommandPalette – quick navigation modal triggered by Cmd+K (or Ctrl+K).
 * Provides a fuzzy-search overlay to jump between pages instantly.
 * Uses Framer Motion AnimatePresence for smooth enter/exit.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ArrowRight } from "lucide-react";

const routes = [
  { label: "Dashboard", path: "/dashboard", description: "View your applications" },
  { label: "New Application", path: "/application/start", description: "Start a new passport application" },
  { label: "Onboarding", path: "/onboarding", description: "Application introduction" },
  { label: "Login", path: "/login", description: "Sign in to your account" },
  { label: "Home", path: "/", description: "Landing page" },
];

function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  /* Listen for Cmd/Ctrl + K globally */
  const toggle = useCallback((e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k") {
      e.preventDefault();
      setOpen((prev) => !prev);
      setQuery("");
    }
    if (e.key === "Escape") setOpen(false);
  }, []);

  useEffect(() => {
    document.addEventListener("keydown", toggle);
    return () => document.removeEventListener("keydown", toggle);
  }, [toggle]);

  const filtered = useMemo(
    () =>
      routes.filter(
        (r) =>
          r.label.toLowerCase().includes(query.toLowerCase()) ||
          r.description.toLowerCase().includes(query.toLowerCase()),
      ),
    [query],
  );

  const go = (path) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed inset-x-0 top-[20%] z-50 mx-auto w-full max-w-lg"
          >
            <div className="mx-4 overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated">
              {/* Search input */}
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <Search size={18} className="text-text-muted" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search pages..."
                  className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                  aria-label="Search pages"
                />
                <kbd className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[10px] text-text-muted">
                  ESC
                </kbd>
              </div>

              {/* Results */}
              <ul className="max-h-64 overflow-y-auto p-2" role="listbox">
                {filtered.map((route) => (
                  <li key={route.path}>
                    <button
                      type="button"
                      onClick={() => go(route.path)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-surface-subtle"
                      role="option"
                    >
                      <div>
                        <p className="font-medium text-text-primary">{route.label}</p>
                        <p className="text-xs text-text-secondary">{route.description}</p>
                      </div>
                      <ArrowRight size={14} className="text-text-muted" />
                    </button>
                  </li>
                ))}
                {!filtered.length && (
                  <p className="px-3 py-4 text-center text-sm text-text-secondary">
                    No results found
                  </p>
                )}
              </ul>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default CommandPalette;
