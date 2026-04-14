import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, FolderKanban, Search, ShieldCheck, ChevronDown, Users, ClipboardList } from "lucide-react";
import { Input } from "./ui/input";
import { useAuth } from "../hooks/useAuth";

export type DashboardPage = "profile" | "projects";

interface DashboardSidebarContentProps {
  activePage?: DashboardPage;
  onNavigate?: (page: DashboardPage) => void;
}

const ADMIN_NAV = [
  { label: "Projects",    path: "/admin/projects",    icon: FolderKanban },
  { label: "Users",       path: "/admin/users",       icon: Users },
  { label: "Submissions", path: "/admin/submissions", icon: ClipboardList },
];

export function DashboardSidebarContent({ activePage = "projects", onNavigate }: DashboardSidebarContentProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role ?? null;
  const isAdmin = role === "admin";

  const { pathname } = window.location;
  const adminActive = pathname.startsWith("/admin");
  const [adminOpen, setAdminOpen] = useState(adminActive);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<
    Array<{ username: string; title: string; profilePictureUrl?: string }>
  >([]);

  const backend = import.meta.env.VITE_BACKEND as string | undefined;
  const authKey = import.meta.env.AUTH_KEY || "ClinAxion-auth";

  const token = useMemo(() => {
    const rawAuth = localStorage.getItem(authKey);
    if (!rawAuth) {
      return null;
    }
    try {
      const parsed = JSON.parse(rawAuth) as { token?: string; accessToken?: string };
      return parsed.token ?? parsed.accessToken ?? null;
    } catch {
      return null;
    }
  }, [authKey]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!q) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    if (!backend) {
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const headers: Record<string, string> = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const base = backend.replace(/\/$/, "");
        const response = await fetch(
          `${base}/api/users/search?search=${encodeURIComponent(q)}&limit=8`,
          { method: "GET", headers, credentials: "include", signal: controller.signal }
        );

        const payload: unknown = response.ok ? await response.json().catch(() => null) : null;

        const list = (() => {
          if (Array.isArray(payload)) return payload;
          const p = payload as { data?: unknown[] | { users?: unknown[]; items?: unknown[] } } | null;
          if (!p) return [];
          if (Array.isArray(p.data)) return p.data;
          if (p.data && typeof p.data === "object") {
            const nested = p.data as { users?: unknown[]; items?: unknown[] };
            if (Array.isArray(nested.users)) return nested.users;
            if (Array.isArray(nested.items)) return nested.items;
          }
          return [];
        })();

        const users = list
          .map((item) => {
            const u = item as {
              username?: string; name?: string; fullName?: string;
              title?: string; slogan?: string;
              profilePictureUrl?: string; avatar?: string;
              specialty?: { name?: string };
            };
            const username = u.username ?? u.name ?? u.fullName ?? "";
            if (!username) return null;
            return {
              username,
              title: u.title ?? u.slogan ?? u.specialty?.name ?? "",
              profilePictureUrl: u.profilePictureUrl ?? u.avatar ?? "",
            };
          })
          .filter((u): u is { username: string; title: string; profilePictureUrl: string } => Boolean(u))
          .slice(0, 8);

        setResults(users);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [backend, searchTerm, token]);

  return (
    <>
      <div className="mb-6 px-3 py-2">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Navigation</p>
      </div>

      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search"
          className="h-10 border-white/10 bg-input-background pl-9 text-sm"
        />

        {searchTerm.trim() ? (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-card/95 backdrop-blur-xl">
            {isSearching ? (
              <p className="px-3 py-2 text-xs text-muted-foreground">Searching...</p>
            ) : results.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted-foreground">No users found</p>
            ) : (
              <ul className="max-h-56 overflow-y-auto py-1">
                {results.map((user) => (
                  <li key={user.username}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left transition-colors hover:bg-white/5"
                      onClick={() => {
                        setSearchTerm("");
                        setResults([]);
                        navigate(`/profiles/u/${encodeURIComponent(user.username)}`);
                      }}
                    >
                      <div className="flex items-center gap-2">
                        {user.profilePictureUrl ? (
                          <img
                            src={user.profilePictureUrl}
                            alt={user.username}
                            className="size-8 rounded-full object-cover border border-white/10"
                          />
                        ) : (
                          <div className="size-8 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-[10px] text-foreground/80 font-semibold">
                            {user.username.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm text-foreground truncate">@{user.username}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.title || "User"}</p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <nav className="space-y-2 tracking-[0.2em]">
        <button
          type="button"
          onClick={() => onNavigate?.("projects")}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
            activePage === "projects"
              ? "border border-primary/20 bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
          }`}
        >
          <FolderKanban className="size-4" />
          Projects
        </button>
        <button
          type="button"
          onClick={() => onNavigate?.("profile")}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
            activePage === "profile"
              ? "border border-primary/20 bg-primary/10 font-medium text-primary"
              : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
          }`}
        >
          <User className="size-4" />
          Profile
        </button>

        {isAdmin && (
          <div className="mt-2">
            {/* Dropdown trigger */}
            <button
              type="button"
              onClick={() => setAdminOpen((v) => !v)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                adminActive
                  ? "border border-violet-500/20 bg-violet-500/10 font-medium text-violet-400"
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
              }`}
            >
              <ShieldCheck className="size-4 shrink-0" />
              <span className="flex-1 text-left">Admin</span>
              <ChevronDown className={`size-3.5 transition-transform duration-200 ${adminOpen ? "rotate-180" : ""}`} />
            </button>

            {/* Dropdown items */}
            {adminOpen && (
              <div className="mt-1 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                {ADMIN_NAV.map(({ label, path, icon: Icon }) => {
                  const active = pathname === path || pathname.startsWith(path + "/");
                  return (
                    <button
                      key={path}
                      type="button"
                      onClick={() => navigate(path)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                        active
                          ? "bg-violet-500/10 text-violet-400 font-medium"
                          : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                      }`}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>
    </>
  );
}

interface DashboardSidebarProps {
  activePage?: DashboardPage;
  onNavigate?: (page: DashboardPage) => void;
}

export function DashboardSidebar({ activePage = "projects", onNavigate }: DashboardSidebarProps) {
  return (
    <aside className="hidden lg:flex w-64 shrink-0 border-r border-white/10 bg-card/40 backdrop-blur-xl">
      <div className="sticky top-0 h-screen w-full p-4">
        <DashboardSidebarContent activePage={activePage} onNavigate={onNavigate} />
      </div>
    </aside>
  );
}
