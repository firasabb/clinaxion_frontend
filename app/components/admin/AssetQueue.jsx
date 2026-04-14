import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Search, ImageIcon, ChevronLeft, ChevronRight, CheckCircle2, XCircle, Clock } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:  { label: "Pending",  classes: "text-amber-400 bg-amber-500/10" },
  approved: { label: "Approved", classes: "text-emerald-400 bg-emerald-500/10" },
  rejected: { label: "Rejected", classes: "text-red-400 bg-red-500/10" },
};

const STATUS_OPTIONS = [
  { value: "",         label: "All statuses" },
  { value: "pending",  label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const inputClass = "h-9 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";

/** @param {{ onLogout: () => void }} props */
export function AssetQueue({ onLogout }) {
  const navigate = useNavigate();

  const [assets, setAssets]     = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]   = useState(false);

  const [search, setSearch]           = useState("");
  const [filterStatus, setFilterStatus] = useState("pending");
  const [filterProject, setFilterProject] = useState("");
  const [filterJob, setFilterJob]         = useState("");

  const [projects, setProjects] = useState([]);
  const [jobs, setJobs]         = useState([]);

  // Load filter options once
  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/projects?limit=200`)
      .then((r) => r.ok ? r.json() : {})
      .then((d) => setProjects(Array.isArray(d) ? d : (d?.data ?? d?.projects ?? [])))
      .catch(() => {});
    apiFetch(`${BACKEND()}/api/admin/jobs?limit=200`)
      .then((r) => r.ok ? r.json() : {})
      .then((d) => setJobs(Array.isArray(d) ? d : (d?.data ?? d?.jobs ?? [])))
      .catch(() => {});
  }, []);

  const fetchAssets = useCallback(async (opts = {}) => {
    const p       = opts.page    ?? page;
    const q       = opts.search  ?? search;
    const status  = opts.status  ?? filterStatus;
    const project = opts.project ?? filterProject;
    const job     = opts.job     ?? filterJob;

    setLoading(true);
    const params = new URLSearchParams({ page: p, limit: 20 });
    if (q)       params.set("search", q);
    if (status)  params.set("status", status);
    if (project) params.set("projectId", project);
    if (job)     params.set("jobId", job);

    try {
      const res  = await apiFetch(`${BACKEND()}/api/assets/review-queue?${params}`);
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : (data?.data ?? data?.assets ?? []);
      setAssets(list);
      setTotal(data?.total ?? list.length);
      setTotalPages(data?.totalPages ?? 1);
      setPage(data?.page ?? p);
    } catch {
      toast.error("Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, [page, search, filterStatus, filterProject, filterJob]);

  useEffect(() => { fetchAssets({ page: 1 }); }, []); // eslint-disable-line

  const applyFilter = (patch) => {
    const next = { page: 1, search, status: filterStatus, project: filterProject, job: filterJob, ...patch };
    if (patch.search  !== undefined) setSearch(patch.search);
    if (patch.status  !== undefined) setFilterStatus(patch.status);
    if (patch.project !== undefined) setFilterProject(patch.project);
    if (patch.job     !== undefined) setFilterJob(patch.job);
    setPage(1);
    fetchAssets(next);
  };

  const goToPage = (p) => { setPage(p); fetchAssets({ page: p }); };

  const getCoordinatorName = (asset) => {
    const u = asset.uploadedBy ?? asset.coordinator ?? asset.userId;
    if (typeof u === "object" && u) return u.name ?? u.username ?? u.email ?? "Unknown";
    return typeof u === "string" ? u : "—";
  };

  const getJobTitle = (asset) => {
    const j = asset.jobId ?? asset.job;
    if (typeof j === "object" && j) return j.title ?? j._id;
    return jobs.find((jb) => (jb._id ?? jb.id) === j)?.title ?? j ?? "—";
  };

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Asset Queue"]} />
      <PageHeader title="Asset Review Queue" description="Review uploaded assets pending approval." />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6 max-w-5xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search assets…"
            value={search}
            onChange={(e) => applyFilter({ search: e.target.value })}
            className={`${inputClass} pl-9 w-56`}
          />
        </div>

        <select value={filterStatus} onChange={(e) => applyFilter({ status: e.target.value })} className={`${inputClass} cursor-pointer`}>
          {STATUS_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>

        <select value={filterProject} onChange={(e) => applyFilter({ project: e.target.value })} className={`${inputClass} cursor-pointer`}>
          <option value="">All projects</option>
          {projects.map((p) => <option key={p._id ?? p.id} value={p._id ?? p.id}>{p.name ?? p.title}</option>)}
        </select>

        <select value={filterJob} onChange={(e) => applyFilter({ job: e.target.value })} className={`${inputClass} cursor-pointer`}>
          <option value="">All jobs</option>
          {jobs.map((j) => <option key={j._id ?? j.id} value={j._id ?? j.id}>{j.title}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="max-w-5xl space-y-4">
        {loading ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-card border border-white/10" />)}
          </div>
        ) : assets.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center rounded-xl border border-white/10 bg-card/40">
            <ImageIcon className="size-10 text-muted-foreground/30 mb-3" />
            <p className="text-sm text-muted-foreground">No assets found.</p>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-white/10 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">File</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Coordinator</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Job</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Consent</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Uploaded</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                    <th className="px-4 py-3 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {assets.map((asset) => {
                    const id          = asset._id ?? asset.id;
                    const fileName    = asset.originalName ?? asset.fileName ?? asset.file?.name ?? "Unnamed file";
                    const fileUrl     = asset.url ?? asset.fileUrl ?? asset.file?.url;
                    const statusMeta  = STATUS_META[asset.status] ?? STATUS_META.pending;
                    const consentDone = asset.hasConsent ?? asset.consent?.confirmed ?? false;
                    const uploadedAt  = asset.createdAt ?? asset.uploadedAt;

                    return (
                      <tr
                        key={id}
                        onClick={() => navigate(`/admin/assets/${id}`, { state: { ids: assets.map((a) => a._id ?? a.id) } })}
                        className="hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="size-10 rounded-lg bg-white/5 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                              {fileUrl ? (
                                <img src={fileUrl} alt="" className="size-full object-cover" onError={(e) => { e.target.style.display = "none"; }} />
                              ) : (
                                <ImageIcon className="size-4 text-muted-foreground" />
                              )}
                            </div>
                            <p className="font-medium text-foreground truncate max-w-[180px]">{fileName}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <p className="text-sm text-muted-foreground">{getCoordinatorName(asset)}</p>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <p className="text-sm text-muted-foreground truncate max-w-[160px]">{getJobTitle(asset)}</p>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          {consentDone ? (
                            <span className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 className="size-3.5" /> Confirmed</span>
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-red-400"><XCircle className="size-3.5" /> Missing</span>
                          )}
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <p className="text-xs text-muted-foreground">
                            {uploadedAt ? new Date(uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusMeta.classes}`}>
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <ChevronRight className="size-4 text-muted-foreground" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs text-muted-foreground">Page {page} of {totalPages} · {total} total</p>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronLeft className="size-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce((acc, p, i, arr) => { if (i > 0 && p - arr[i - 1] > 1) acc.push("…"); acc.push(p); return acc; }, [])
                    .map((item, i) =>
                      item === "…" ? (
                        <span key={`e-${i}`} className="px-1 text-xs text-muted-foreground">…</span>
                      ) : (
                        <button key={item} type="button" onClick={() => goToPage(item)} disabled={loading} className={`size-7 rounded-lg text-xs font-medium transition-colors ${item === page ? "bg-primary/20 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"}`}>{item}</button>
                      )
                    )
                  }
                  <button type="button" onClick={() => goToPage(page + 1)} disabled={page >= totalPages || loading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  );
}
