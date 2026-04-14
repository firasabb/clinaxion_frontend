import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const ANNOTATION_TYPES = ["bbox", "polygon", "classification", "landmark", "segmentation", "free_text"];
const SPECIALTIES = ["Dentistry", "Radiology", "Ophthalmology", "Pathology", "Neurology", "Cardiology", "Oncology", "General"];
const ROLES = [
  { value: "data_collector", label: "Data Collector" },
  { value: "data_annotator", label: "Data Annotator" },
  { value: "qa",             label: "QA Reviewer" },
  { value: "moderator",      label: "Moderator" },
];

function Field({ label, required, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

/** @param {{ onLogout: () => void }} props */
export function EditProject({ onLogout }) {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [loading, setLoading]       = useState(true);
  const [form, setForm]             = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // jobs list
  const [jobs, setJobs]             = useState([]);
  const [jobsTotal, setJobsTotal]   = useState(0);
  const [jobsPage, setJobsPage]     = useState(1);
  const [jobsTotalPages, setJobsTotalPages] = useState(1);
  const [jobsLoading, setJobsLoading]       = useState(false);
  const [jobsSearch, setJobsSearch] = useState("");
  const [jobsStatus, setJobsStatus] = useState("");
  const [deletingJob, setDeletingJob] = useState(null);

  // fetch project form data once
  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/projects/${projectId}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => {
        const p = d?.project ?? d;
        setForm({
          title:          p.title ?? p.name ?? "",
          description:    p.description ?? "",
          specialty:      p.specialty ?? "",
          annotationType: p.annotationType ?? "",
          status:         p.status ?? "active",
          deadline:       p.deadline ? p.deadline.slice(0, 10) : "",
          maxAnnotators:  p.maxAnnotators ?? "",
          rolesNeeded:    p.rolesNeeded ?? [],
        });
      })
      .catch(() => { toast.error("Failed to load project"); navigate("/admin/projects"); })
      .finally(() => setLoading(false));
  }, [projectId, navigate]);

  // fetch jobs (called on mount and when filters/page change)
  const fetchJobs = useCallback(async (opts = {}) => {
    const page   = opts.page   ?? jobsPage;
    const search = opts.search ?? jobsSearch;
    const status = opts.status ?? jobsStatus;

    setJobsLoading(true);
    const params = new URLSearchParams({ projectId, page, limit: 20 });
    if (search) params.set("search", search);
    if (status) params.set("status", status);

    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/jobs?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      // support both paginated { data, total, page, totalPages } and flat array
      if (Array.isArray(data)) {
        setJobs(data);
        setJobsTotal(data.length);
        setJobsTotalPages(1);
      } else {
        const list = data?.data ?? data?.jobs ?? [];
        setJobs(list);
        setJobsTotal(data?.total ?? list.length);
        setJobsTotalPages(data?.totalPages ?? 1);
        setJobsPage(data?.page ?? page);
      }
    } catch {
      toast.error("Failed to load jobs");
    } finally {
      setJobsLoading(false);
    }
  }, [projectId, jobsPage, jobsSearch, jobsStatus]);

  useEffect(() => { fetchJobs({ page: 1 }); }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const toggleRole = (role) => {
    set("rolesNeeded", form.rolesNeeded.includes(role)
      ? form.rolesNeeded.filter((r) => r !== role)
      : [...form.rolesNeeded, role]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim())      { toast.error("Project name is required"); return; }
    if (!form.annotationType)    { toast.error("Annotation type is required"); return; }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects/${projectId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:          form.title.trim(),
          description:    form.description.trim(),
          specialty:      form.specialty,
          annotationType: form.annotationType,
          status:         form.status,
          deadline:       form.deadline || null,
          maxAnnotators:  form.maxAnnotators ? Number(form.maxAnnotators) : undefined,
          rolesNeeded:    form.rolesNeeded,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to update project");
      }

      toast.success("Project updated");
      navigate("/admin/projects");
    } catch (err) {
      toast.error(err.message || "Failed to update project");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!confirm("Delete this job? This cannot be undone.")) return;
    setDeletingJob(jobId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/jobs/${jobId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Job deleted");
      fetchJobs({ page: jobsPage });
    } catch {
      toast.error("Failed to delete job");
    } finally {
      setDeletingJob(null);
    }
  };

  const inputClass  = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  if (loading || !form) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="space-y-3 max-w-2xl animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", form.title, "Edit"]} />
      <PageHeader title="Edit Project" description="Update project settings." />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Project Details</p>

          <Field label="Project Name" required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Specialty">
              <select value={form.specialty} onChange={(e) => set("specialty", e.target.value)} className={selectClass}>
                <option value="">Select specialty</option>
                {SPECIALTIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>

            <Field label="Annotation Type" required>
              <select value={form.annotationType} onChange={(e) => set("annotationType", e.target.value)} className={selectClass}>
                <option value="">Select type</option>
                {ANNOTATION_TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace("_", " ")}</option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Status">
              <select value={form.status} onChange={(e) => set("status", e.target.value)} className={selectClass}>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </Field>

            <Field label="Deadline">
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => set("deadline", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Max Annotators">
            <input
              type="number"
              min={1}
              value={form.maxAnnotators}
              onChange={(e) => set("maxAnnotators", e.target.value)}
              placeholder="No limit"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Roles Needed</p>
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(({ value, label }) => {
              const checked = form.rolesNeeded.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggleRole(value)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-left transition-colors ${
                    checked
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-white/10 bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10"
                  }`}
                >
                  <div className={`size-4 rounded border flex items-center justify-center shrink-0 ${
                    checked ? "border-primary bg-primary" : "border-white/20"
                  }`}>
                    {checked && <span className="text-white text-[10px] font-bold">✓</span>}
                  </div>
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? "Saving…" : "Save Changes"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/projects")}
            className="px-6 py-2.5 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* ── Jobs section ── */}
      <div className="max-w-2xl mt-10 space-y-4">
        {/* header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Jobs</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{jobsTotal} job{jobsTotal !== 1 ? "s" : ""}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/admin/projects/${projectId}/jobs/new`)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="size-3.5" /> New Job
          </button>
        </div>

        {/* filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search jobs…"
              value={jobsSearch}
              onChange={(e) => {
                setJobsSearch(e.target.value);
                setJobsPage(1);
                fetchJobs({ page: 1, search: e.target.value });
              }}
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/10 bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
            />
          </div>
          <select
            value={jobsStatus}
            onChange={(e) => {
              setJobsStatus(e.target.value);
              setJobsPage(1);
              fetchJobs({ page: 1, status: e.target.value });
            }}
            className="h-9 px-3 rounded-lg border border-white/10 bg-card text-xs text-muted-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
          >
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="complete">Complete</option>
          </select>
        </div>

        {/* table */}
        {jobsLoading && jobs.length === 0 ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center py-12 rounded-xl border border-white/10 bg-card/40 text-center">
            <p className="text-sm text-muted-foreground">{jobsSearch || jobsStatus ? "No jobs match your filters." : "No jobs yet."}</p>
            {!jobsSearch && !jobsStatus && (
              <button
                type="button"
                onClick={() => navigate(`/admin/projects/${projectId}/jobs/new`)}
                className="mt-3 text-xs text-primary hover:underline"
              >
                Create the first job →
              </button>
            )}
          </div>
        ) : (
          <div className={`rounded-xl border border-white/10 overflow-hidden transition-opacity ${jobsLoading ? "opacity-50 pointer-events-none" : ""}`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Annotation</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {jobs.map((job) => {
                  const jId = job._id ?? job.id;
                  const statusCls =
                    job.status === "active"   ? "text-emerald-400 bg-emerald-500/10" :
                    job.status === "paused"   ? "text-amber-400 bg-amber-500/10" :
                    job.status === "complete" ? "text-zinc-400 bg-zinc-500/10" :
                                               "text-blue-400 bg-blue-500/10";
                  return (
                    <tr key={jId} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground truncate max-w-[180px]">{job.title}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground capitalize hidden sm:table-cell">
                        {job.taskType ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground capitalize hidden md:table-cell">
                        {job.annotationType?.replace("_", " ") ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusCls}`}>
                          {job.status ?? "draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/jobs/${jId}/edit`)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                            title="Edit job"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(jId)}
                            disabled={deletingJob === jId}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                            title="Delete job"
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

        {/* pagination */}
        {jobsTotalPages > 1 && (
          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-muted-foreground">Page {jobsPage} of {jobsTotalPages}</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => { setJobsPage(jobsPage - 1); fetchJobs({ page: jobsPage - 1 }); }}
                disabled={jobsPage <= 1 || jobsLoading}
                className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => { setJobsPage(jobsPage + 1); fetchJobs({ page: jobsPage + 1 }); }}
                disabled={jobsPage >= jobsTotalPages || jobsLoading}
                className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
