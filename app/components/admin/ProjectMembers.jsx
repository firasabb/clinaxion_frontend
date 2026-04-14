import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { UserPlus, Trash2, Search, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const ROLE_OPTIONS = [
  { value: "coordinator", label: "Coordinator" },
  { value: "annotator", label: "Annotator" },
  { value: "qa",             label: "QA" },
  { value: "reviewer", label: "Reviewer" },
  { value: "moderator",      label: "Moderator" },
  { value: "admin",          label: "Admin" },
];

const STATUS_OPTIONS = [
  { value: "",         label: "All statuses" },
  { value: "invited",  label: "Invited" },
  { value: "active",   label: "Active" },
  { value: "removed",  label: "Removed" },
];

const ROLE_META = {
  admin:          "bg-violet-500/15 text-violet-400 border-violet-500/30",
  moderator:      "bg-blue-500/15 text-blue-400 border-blue-500/30",
  collector:       "bg-amber-500/15 text-amber-400 border-amber-500/30",
  annotator:       "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  qa:             "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  reviewer:       "bg-pink-500/15 text-pink-400 border-pink-500/30",
};

/** @param {{ onLogout: () => void }} props */
export function ProjectMembers({ onLogout }) {
  const navigate = useNavigate();
  const { projectId } = useParams();

  // project meta
  const [project, setProject]   = useState(null);

  // members pagination state
  const [members, setMembers]       = useState([]);
  const [total, setTotal]           = useState(0);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterRole, setFilterRole]     = useState("");

  // add-member state
  const [allUsers, setAllUsers]     = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [addRole, setAddRole]       = useState("annotator");
  const [adding, setAdding]         = useState(false);

  // row actions
  const [removing, setRemoving]         = useState(null);
  const [updatingRole, setUpdatingRole] = useState(null);

  const [loading, setLoading]           = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);

  // ── Fetch paginated members ────────────────────────────────────────────────
  const fetchMembers = useCallback(async (opts = {}) => {
    const p      = opts.page   ?? page;
    const status = opts.status ?? filterStatus;
    const role   = opts.role   ?? filterRole;

    setMembersLoading(true);
    const params = new URLSearchParams({ membersPage: p, membersLimit: 20 });
    if (status) params.set("membersStatus", status);
    if (role)   params.set("membersRole", role);

    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/projects/${projectId}?${params}`);
      const data = await res.json();
      const p_data = data?.project ?? data;

      if (!project) setProject(p_data);

      const paginated = p_data?.members ?? {};
      setMembers(paginated.data ?? []);
      setTotal(paginated.total ?? 0);
      setTotalPages(paginated.totalPages ?? 1);
      setPage(paginated.page ?? p);
    } catch {
      toast.error("Failed to load members");
    } finally {
      setMembersLoading(false);
    }
  }, [projectId, page, filterStatus, filterRole, project]);

  // ── Initial load: project meta + users list + first members page ──────────
  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiFetch(`${BACKEND()}/api/admin/projects/${projectId}?membersPage=1&membersLimit=20`)
        .then((r) => r.ok ? r.json() : Promise.reject()),
      apiFetch(`${BACKEND()}/api/admin/users`)
        .then((r) => r.ok ? r.json() : {})
        .then((d) => Array.isArray(d) ? d : d?.data ?? d?.users ?? []),
    ])
      .then(([projData, users]) => {
        const p = projData?.project ?? projData;
        setProject(p);
        const paginated = p?.members ?? {};
        setMembers(paginated.data ?? []);
        setTotal(paginated.total ?? 0);
        setTotalPages(paginated.totalPages ?? 1);
        setPage(paginated.page ?? 1);
        setAllUsers(users);
      })
      .catch(() => toast.error("Failed to load project"))
      .finally(() => setLoading(false));
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Filter / page change ──────────────────────────────────────────────────
  const applyFilters = (patch) => {
    const next = { page: 1, status: filterStatus, role: filterRole, ...patch };
    if (patch.status !== undefined) setFilterStatus(patch.status);
    if (patch.role   !== undefined) setFilterRole(patch.role);
    setPage(1);
    fetchMembers(next);
  };

  const goToPage = (p) => {
    setPage(p);
    fetchMembers({ page: p });
  };

  // ── Current member ids (to exclude from add-user dropdown) ────────────────
  const memberIds = new Set(members.map((m) => (typeof m.userId === "object" ? m.userId?._id : m.userId) ?? m.user?._id ?? m.user));

  const filteredUsers = allUsers.filter((u) => {
    const id = u._id ?? u.id;
    if (memberIds.has(id)) return false;
    const q = userSearch.toLowerCase();
    return !q || (u.name ?? u.username ?? u.email ?? "").toLowerCase().includes(q);
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!selectedUser) { toast.error("Select a user to add"); return; }
    setAdding(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects/${projectId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: selectedUser, roles: [addRole] }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to add member");
      }
      setSelectedUser("");
      toast.success("Member added");
      fetchMembers({ page: 1 });
      setPage(1);
    } catch (err) {
      toast.error(err.message || "Failed to add member");
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    setUpdatingRole(userId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects/${projectId}/members/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roles: [newRole] }),
      });
      if (!res.ok) throw new Error();
      setMembers((prev) =>
        prev.map((m) => (m.userId ?? m.user?._id ?? m.user) === userId ? { ...m, roles: [newRole], role: newRole } : m)
      );
      toast.success("Role updated");
    } catch {
      toast.error("Failed to update role");
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleRemove = async (userId) => {
    if (!confirm("Remove this member from the project?")) return;
    setRemoving(userId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects/${projectId}/members/${userId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      toast.success("Member removed");
      // refetch current page (may shrink)
      fetchMembers({ page });
    } catch {
      toast.error("Failed to remove member");
    } finally {
      setRemoving(null);
    }
  };

  const getUserName = (member) => {
    // userId may be a populated object
    const user = member.userId;
    if (typeof user === "object" && user) return user.name ?? user.username ?? user.email ?? "Unknown";
    // fall back to allUsers lookup using the id string
    const id = typeof user === "string" ? user : (member.user?._id ?? member.user);
    const found = allUsers.find((u) => (u._id ?? u.id) === id);
    return found?.name ?? found?.username ?? found?.email ?? "Unknown";
  };

  // ── Styles ────────────────────────────────────────────────────────────────
  const inputClass  = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", project?.title ?? project?.name ?? projectId, "Members"]} />
      <PageHeader title="Project Members" description="Assign and manage team members for this project." />

      {loading ? (
        <div className="space-y-3 animate-pulse max-w-3xl">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-card border border-white/10" />
          ))}
        </div>
      ) : (
        <div className="max-w-3xl space-y-6">

          {/* ── Add member ── */}
          <div className="rounded-xl border border-white/10 bg-card p-5 space-y-4">
            <p className="text-sm font-semibold text-foreground">Add Member</p>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search users to add…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>

            <div className="flex gap-3">
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className={`${selectClass} flex-1`}
              >
                <option value="">Select a user…</option>
                {filteredUsers.map((u) => {
                  const id = u._id ?? u.id;
                  return <option key={id} value={id}>{u.name ?? u.username ?? u.email ?? id}</option>;
                })}
              </select>

              <select
                value={addRole}
                onChange={(e) => setAddRole(e.target.value)}
                className="h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
              >
                {ROLE_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAdd}
                disabled={adding || !selectedUser}
                className="flex items-center gap-2 px-4 h-10 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0"
              >
                <UserPlus className="size-4" />
                {adding ? "Adding…" : "Add"}
              </button>
            </div>
          </div>

          {/* ── Members list ── */}
          <div className="space-y-3">
            {/* header + filters */}
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Users className="size-4 text-muted-foreground" />
                {total} member{total !== 1 ? "s" : ""}
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <select
                  value={filterStatus}
                  onChange={(e) => applyFilters({ status: e.target.value })}
                  className="h-8 px-2 rounded-lg border border-white/10 bg-card text-xs text-muted-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
                >
                  {STATUS_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>

                <select
                  value={filterRole}
                  onChange={(e) => applyFilters({ role: e.target.value })}
                  className="h-8 px-2 rounded-lg border border-white/10 bg-card text-xs text-muted-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
                >
                  <option value="">All roles</option>
                  {ROLE_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* table */}
            {members.length === 0 && !membersLoading ? (
              <div className="flex flex-col items-center py-16 text-center rounded-xl border border-white/10 bg-card/40">
                <Users className="size-10 text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">No members found.</p>
              </div>
            ) : (
              <div className={`rounded-xl border border-white/10 overflow-hidden transition-opacity ${membersLoading ? "opacity-50 pointer-events-none" : ""}`}>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">User</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Role</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {members.map((member) => {
                      const userId    = (typeof member.userId === "object" ? member.userId?._id : member.userId) ?? member.user?._id ?? member.user;
                      const name      = getUserName(member);
                      const activeRole = (Array.isArray(member.roles) ? member.roles[0] : null) ?? member.role ?? "";
                      const roleCls   = ROLE_META[activeRole] ?? "bg-white/10 text-zinc-400 border-white/10";
                      return (
                        <tr key={userId} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">{name}</p>
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            {member.status && (
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                member.status === "active"  ? "text-emerald-400 bg-emerald-500/10" :
                                member.status === "invited" ? "text-amber-400 bg-amber-500/10" :
                                                              "text-zinc-400 bg-zinc-500/10"
                              }`}>
                                {member.status}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={activeRole}
                              disabled={updatingRole === userId}
                              onChange={(e) => handleUpdateRole(userId, e.target.value)}
                              className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer bg-transparent disabled:opacity-50 ${roleCls}`}
                            >
                              {ROLE_OPTIONS.map(({ value, label }) => (
                                <option key={value} value={value} className="bg-zinc-900 text-foreground">{label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemove(userId)}
                              disabled={removing === userId}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                              title="Remove member"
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

            {/* pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-muted-foreground">
                  Page {page} of {totalPages} · {total} total
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(page - 1)}
                    disabled={page <= 1 || membersLoading}
                    className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors disabled:opacity-30"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce((acc, p, i, arr) => {
                      if (i > 0 && p - arr[i - 1] > 1) acc.push("…");
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((item, i) =>
                      item === "…" ? (
                        <span key={`ellipsis-${i}`} className="px-1 text-xs text-muted-foreground">…</span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          onClick={() => goToPage(item)}
                          disabled={membersLoading}
                          className={`size-7 rounded-lg text-xs font-medium transition-colors ${
                            item === page
                              ? "bg-primary/20 text-primary border border-primary/30"
                              : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                          }`}
                        >
                          {item}
                        </button>
                      )
                    )
                  }
                  <button
                    type="button"
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages || membersLoading}
                    className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors disabled:opacity-30"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/projects")}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back to Projects
          </button>
        </div>
      )}
    </AdminLayout>
  );
}
