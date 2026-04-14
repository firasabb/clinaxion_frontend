import { useEffect, useState } from "react";
import { Search, Users as UsersIcon, Shield, UserCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const ROLE_META = {
  admin:          { label: "Admin",      classes: "text-violet-400 bg-violet-500/10" },
  moderator:      { label: "Moderator",  classes: "text-blue-400 bg-blue-500/10" },
  data_collector: { label: "Collector",  classes: "text-amber-400 bg-amber-500/10" },
  data_annotator: { label: "Annotator",  classes: "text-cyan-400 bg-cyan-500/10" },
  qa:             { label: "QA",         classes: "text-emerald-400 bg-emerald-500/10" },
  user:           { label: "User",       classes: "text-zinc-400 bg-zinc-500/10" },
};

const ALL_ROLES = ["admin", "moderator", "data_annotator", "data_collector", "qa", "user"];

/** @param {{ onLogout: () => void }} props */
export function AdminUsers({ onLogout }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [changingRole, setChangingRole] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/users`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setUsers(Array.isArray(d) ? d : d?.data ?? d?.users ?? []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setChangingRole(userId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });
      if (!res.ok) throw new Error();
      setUsers((prev) => prev.map((u) => (u._id ?? u.id) === userId ? { ...u, role: newRole } : u));
      toast.success("Role updated");
    } catch {
      toast.error("Failed to update role");
    } finally {
      setChangingRole(null);
    }
  };

  const handleDelete = async (userId) => {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    setDeleting(userId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/users/${userId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setUsers((prev) => prev.filter((u) => (u._id ?? u.id) !== userId));
      toast.success("User deleted");
    } catch {
      toast.error("Failed to delete user");
    } finally {
      setDeleting(null);
    }
  };

  const visible = users.filter((u) => {
    const matchRole = filterRole === "all" || u.role === filterRole;
    const q = search.trim().toLowerCase();
    const matchSearch = !q ||
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.username?.toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  const stats = [
    { label: "Total",      value: users.length,                                              color: "text-foreground" },
    { label: "Annotators", value: users.filter((u) => u.role === "data_annotator").length,   color: "text-cyan-400" },
    { label: "Collectors", value: users.filter((u) => u.role === "data_collector").length,   color: "text-amber-400" },
    { label: "QA",         value: users.filter((u) => u.role === "qa").length,               color: "text-emerald-400" },
  ];

  return (
    <AdminLayout onLogout={onLogout}>
      <PageHeader title="Users" description="Manage user accounts and roles." />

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
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-white/10 flex-wrap">
          {["all", ...ALL_ROLES].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilterRole(r)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                filterRole === r ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-card border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <UsersIcon className="size-12 text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium">No users found</p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">User</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Email</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Role</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Joined</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visible.map((u) => {
                const id = u._id ?? u.id;
                const roleMeta = ROLE_META[u.role] ?? ROLE_META.user;
                return (
                  <tr key={id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="size-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {(u.name ?? u.username ?? "?").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground truncate">{u.name ?? u.username ?? "—"}</p>
                          {u.username && u.name && (
                            <p className="text-xs text-muted-foreground">@{u.username}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell truncate max-w-[200px]">
                      {u.email ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role ?? "user"}
                        onChange={(e) => handleRoleChange(id, e.target.value)}
                        disabled={changingRole === id}
                        className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer disabled:opacity-50 ${roleMeta.classes}`}
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r} className="bg-background text-foreground">
                            {r.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleDelete(id)}
                        disabled={deleting === id}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                        title="Delete user"
                      >
                        <Trash2 className="size-4" />
                      </button>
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
