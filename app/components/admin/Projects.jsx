import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FolderKanban, Plus, Search, Pencil, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  active:    { label: "Active",    classes: "text-emerald-400 bg-emerald-500/10" },
  paused:    { label: "Paused",    classes: "text-amber-400 bg-amber-500/10" },
  completed: { label: "Completed", classes: "text-zinc-400 bg-zinc-500/10" },
};

/** @param {{ onLogout: () => void }} props */
export function AdminProjects({ onLogout }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/projects`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setProjects(Array.isArray(d) ? d : d?.data ?? d?.projects ?? []))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm("Delete this project? This cannot be undone.")) return;
    setDeleting(id);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setProjects((prev) => prev.filter((p) => (p._id ?? p.id) !== id));
      toast.success("Project deleted");
    } catch {
      toast.error("Failed to delete project");
    } finally {
      setDeleting(null);
    }
  };

  const visible = projects.filter((p) => {
    const matchStatus = filterStatus === "all" || p.status === filterStatus;
    const matchSearch = !search.trim() || p.title?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const stats = [
    { label: "Total",     value: projects.length,                                              color: "text-foreground" },
    { label: "Active",    value: projects.filter((p) => p.status === "active").length,         color: "text-emerald-400" },
    { label: "Paused",    value: projects.filter((p) => p.status === "paused").length,         color: "text-amber-400" },
    { label: "Completed", value: projects.filter((p) => p.status === "completed").length,      color: "text-zinc-400" },
  ];

  return (
    <AdminLayout onLogout={onLogout}>
      <PageHeader
        title="Projects"
        description="Manage all annotation and collection projects."
        action={
          <button
            type="button"
            onClick={() => navigate("/admin/projects/new")}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="size-4" /> New Project
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-card p-4 text-center">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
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
          {["all", "active", "paused", "completed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                filterStatus === s ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-card border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <FolderKanban className="size-12 text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium">No projects found</p>
          <p className="text-sm text-muted-foreground mt-1">Create your first project to get started.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Project</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Progress</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visible.map((p) => {
                const id = p._id ?? p.id;
                const meta = STATUS_META[p.status] ?? STATUS_META.active;
                const total = p.taskStats?.total ?? 0;
                const completed = p.taskStats?.completed ?? 0;
                const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                return (
                  <tr key={id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <FolderKanban className="size-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{p.title}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Users className="size-3" /> {p.teamSize ?? 0} members
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground capitalize hidden sm:table-cell">
                      {p.annotationType?.replace("_", " ") ?? "—"}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground w-8 shrink-0">{pct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${meta.classes}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${id}/jobs/new`)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Add Job"
                        >
                          <Plus className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${id}/members`)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                          title="Members"
                        >
                          <Users className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/projects/${id}/edit`)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(id)}
                          disabled={deleting === id}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
