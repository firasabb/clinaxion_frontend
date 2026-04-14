import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ClipboardList, Eye, CheckCircle2, XCircle, Clock } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:            { label: "Pending",           classes: "text-amber-400 bg-amber-500/10",   icon: Clock },
  approved:           { label: "Approved",          classes: "text-emerald-400 bg-emerald-500/10", icon: CheckCircle2 },
  rejected:           { label: "Rejected",          classes: "text-red-400 bg-red-500/10",        icon: XCircle },
  revision_requested: { label: "Needs Revision",    classes: "text-violet-400 bg-violet-500/10",  icon: Clock },
};

/** @param {{ onLogout: () => void }} props */
export function AdminSubmissions({ onLogout }) {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/submissions`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setSubmissions(Array.isArray(d) ? d : d?.data ?? d?.submissions ?? []))
      .catch(() => setSubmissions([]))
      .finally(() => setLoading(false));
  }, []);

  const visible = submissions.filter((s) => {
    const matchStatus = filterStatus === "all" || s.status === filterStatus;
    const q = search.trim().toLowerCase();
    const matchSearch = !q ||
      s.task?.title?.toLowerCase().includes(q) ||
      s.submittedBy?.name?.toLowerCase().includes(q) ||
      s.submittedBy?.email?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const paginated = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const totalPages = Math.ceil(visible.length / PAGE_SIZE);

  const stats = [
    { label: "Total",    value: submissions.length,                                                      color: "text-foreground" },
    { label: "Pending",  value: submissions.filter((s) => s.status === "pending").length,                color: "text-amber-400" },
    { label: "Approved", value: submissions.filter((s) => s.status === "approved").length,               color: "text-emerald-400" },
    { label: "Rejected", value: submissions.filter((s) => s.status === "rejected").length,               color: "text-red-400" },
  ];

  return (
    <AdminLayout onLogout={onLogout}>
      <PageHeader title="Submissions" description="View and manage all annotation submissions." />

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
            placeholder="Search by task or user…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          />
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-white/10">
          {["all", "pending", "approved", "rejected", "revision_requested"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setFilterStatus(s); setPage(1); }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                filterStatus === s ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.replace("_", " ")}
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
      ) : paginated.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <ClipboardList className="size-12 text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium">No submissions found</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-white/10 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Task</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Submitted By</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Version</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Date</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {paginated.map((sub) => {
                  const id = sub._id ?? sub.id;
                  const meta = STATUS_META[sub.status] ?? STATUS_META.pending;
                  const Icon = meta.icon;
                  return (
                    <tr key={id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground truncate max-w-[200px]">
                          {sub.task?.title ?? `Task ${sub.task?._id ?? "—"}`}
                        </p>
                        {sub.data?.confidence != null && (
                          <p className="text-xs text-muted-foreground">Confidence {sub.data.confidence}/5</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">
                        {sub.submittedBy?.name ?? sub.submittedBy?.email ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full w-fit ${meta.classes}`}>
                          <Icon className="size-3" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                        v{sub.version ?? 1}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs hidden md:table-cell">
                        {sub.createdAt
                          ? new Date(sub.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/submissions/${id}`)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Review"
                        >
                          <Eye className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-xs text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, visible.length)} of {visible.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                >
                  Previous
                </button>
                <span className="px-3 py-1.5 text-xs text-foreground">{page} / {totalPages}</span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
}
