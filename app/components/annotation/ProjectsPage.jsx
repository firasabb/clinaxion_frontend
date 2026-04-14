import { useEffect, useState } from "react";
import { FolderKanban, Search, MessageSquare } from "lucide-react";
import { DashboardSidebar } from "../DashboardSidebar";
import { DashboardHeader } from "../DashboardHeader";
import { ProjectCard } from "./ProjectCard";
import { apiFetch } from "../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_FILTERS = ["all", "active", "paused", "completed"];

/**
 * @param {{ activePage: string, onNavigate: Function, onLogout: Function }} props
 */
export function ProjectsPage({ activePage, onNavigate, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [userStats, setUserStats] = useState(null);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/users/userStats`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setUserStats(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/projects`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.projects ?? data?.data ?? [];
        setProjects(list);
      })
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  const visible = projects.filter((p) => {
    const matchStatus = filter === "all" || p.status === filter;
    const matchSearch = !search.trim() || (p.name ?? p.title ?? "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="min-h-screen bg-background lg:flex">
      <DashboardSidebar activePage={activePage} onNavigate={onNavigate} />

      <div className="flex-1 min-w-0">
        <DashboardHeader onLogout={onLogout} />

        <main className="max-w-5xl mx-auto px-4 py-8">
          {/* Page title */}
          <div className="flex items-center gap-3 mb-8">
            <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <FolderKanban className="size-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">Projects</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Projects that are currently active or that you have participated in. Click on a project to view details.
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search projects…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-white/10">
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(s)}
                  className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                    filter === s
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { label: "Total",     value: projects.length,                                               color: "text-foreground" },
              { label: "Active",    value: projects.filter((p) => p.status === "active").length,          color: "text-emerald-400" },
              { label: "Paused",    value: projects.filter((p) => p.status === "paused").length,          color: "text-amber-400" },
              { label: "Completed", value: projects.filter((p) => p.status === "completed").length,       color: "text-muted-foreground" },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-xl border border-white/10 bg-card p-4 text-center">
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Grid */}
          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-48 rounded-2xl border border-white/10 bg-card animate-pulse" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <FolderKanban className="size-12 text-muted-foreground/40 mb-4" />
              <p className="text-foreground font-medium">No projects found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {search ? "Try a different search term." : "You haven't been assigned to any projects yet."}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {visible.map((project) => (
                <ProjectCard key={project._id ?? project.id} project={project} />
              ))}
            </div>
          )}

          {/* User Stats Widget */}
          {userStats && (
            <div className="rounded-xl border border-white/10 bg-card p-5 mt-8">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-foreground">My Stats</p>
                {userStats.unreadMessages > 0 && (
                  <span className="flex items-center gap-1.5 text-xs text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                    <MessageSquare className="size-3.5" />
                    {userStats.unreadMessages} unread
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div className="rounded-lg bg-white/5 p-3 text-center">
                  <p className="text-lg font-bold text-amber-400">{userStats.submissions.pending}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending submissions</p>
                </div>
                <div className="rounded-lg bg-white/5 p-3 text-center">
                  <p className="text-lg font-bold text-emerald-400">{userStats.submissions.approved}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Approved submissions</p>
                </div>
                <div className="rounded-lg bg-white/5 p-3 text-center">
                  <p className="text-lg font-bold text-red-400">{userStats.submissions.rejected}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Rejected submissions</p>
                </div>
                <div className="rounded-lg bg-white/5 p-3 text-center">
                  <p className="text-lg font-bold text-foreground">{userStats.assets.approved}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Approved assets</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10">
                <div className="text-center">
                  <p className="text-sm font-semibold text-foreground">${userStats.wallet.balance.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Balance</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-amber-400">${userStats.wallet.pendingBalance.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Pending</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-emerald-400">${userStats.wallet.lifetimeEarned.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Lifetime earned</p>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
