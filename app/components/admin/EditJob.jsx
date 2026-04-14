import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { X, Plus, Pencil, Trash2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const TASK_TYPES       = ["collection", "annotation", "validation"];
const MEDIA_TYPES      = ["image", "text", "video"];
const ANNOTATION_TYPES = ["classification", "bbox", "polygon", "landmark", "free_text"];
const STATUS_OPTIONS   = ["draft", "active", "paused", "complete"];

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
export function EditJob({ onLogout }) {
  const navigate  = useNavigate();
  const { jobId } = useParams();

  const [loading, setLoading]           = useState(true);
  const [form, setForm]                 = useState(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [labelInput, setLabelInput]     = useState("");
  const [submitting, setSubmitting]     = useState(false);

  // tasks
  const [tasks, setTasks]               = useState([]);
  const [tasksTotal, setTasksTotal]     = useState(0);
  const [tasksPage, setTasksPage]       = useState(1);
  const [tasksTotalPages, setTasksTotalPages] = useState(1);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksSearch, setTasksSearch]   = useState("");
  const [tasksStatus, setTasksStatus]   = useState("");
  const [deletingTask, setDeletingTask] = useState(null);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/jobs/${jobId}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => {
        const j = d?.job ?? d;
        const project = j.projectId;
        setProjectTitle(typeof project === "object" ? (project.title ?? project.name ?? "") : "");
        setForm({
          title:          j.title ?? "",
          description:    j.description ?? "",
          taskType:       j.taskType ?? "annotation",
          mediaType:      j.mediaType ?? "image",
          annotationType: j.annotationType ?? "bbox",
          labels:         Array.isArray(j.labels) ? j.labels : [],
          instructions:   j.instructions ?? "",
          payMin:         j.payRange?.min ?? "",
          payMax:         j.payRange?.max ?? "",
          minAnnotators:  j.minAnnotators ?? 2,
          status:         j.status ?? "draft",
        });
      })
      .catch(() => { toast.error("Failed to load job"); navigate(-1); })
      .finally(() => setLoading(false));
  }, [jobId, navigate]);

  const fetchTasks = useCallback(async (opts = {}) => {
    const page   = opts.page   ?? tasksPage;
    const search = opts.search ?? tasksSearch;
    const status = opts.status ?? tasksStatus;

    setTasksLoading(true);
    const params = new URLSearchParams({ jobId, page, limit: 20 });
    if (search) params.set("search", search);
    if (status) params.set("status", status);

    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/tasks?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (Array.isArray(data)) {
        setTasks(data);
        setTasksTotal(data.length);
        setTasksTotalPages(1);
      } else {
        const list = data?.data ?? data?.tasks ?? [];
        setTasks(list);
        setTasksTotal(data?.total ?? list.length);
        setTasksTotalPages(data?.totalPages ?? 1);
        setTasksPage(data?.page ?? page);
      }
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setTasksLoading(false);
    }
  }, [jobId, tasksPage, tasksSearch, tasksStatus]);

  useEffect(() => { fetchTasks({ page: 1 }); }, [jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDeleteTask = async (taskId) => {
    if (!confirm("Delete this task? This cannot be undone.")) return;
    setDeletingTask(taskId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Task deleted");
      fetchTasks({ page: tasksPage });
    } catch {
      toast.error("Failed to delete task");
    } finally {
      setDeletingTask(null);
    }
  };

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const addLabel = () => {
    const val = labelInput.trim();
    if (!val || form.labels.includes(val)) return;
    set("labels", [...form.labels, val]);
    setLabelInput("");
  };

  const removeLabel = (label) => set("labels", form.labels.filter((l) => l !== label));

  const handleLabelKeyDown = (e) => {
    if (e.key === "Enter") { e.preventDefault(); addLabel(); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim())           { toast.error("Title is required"); return; }
    if (!form.payMin || !form.payMax) { toast.error("Pay range is required"); return; }
    if (Number(form.payMin) > Number(form.payMax)) { toast.error("Min pay cannot exceed max pay"); return; }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:          form.title.trim(),
          description:    form.description.trim(),
          taskType:       form.taskType,
          mediaType:      form.mediaType,
          annotationType: form.annotationType,
          labels:         form.labels,
          instructions:   form.instructions.trim(),
          payRange:       { min: Number(form.payMin), max: Number(form.payMax) },
          minAnnotators:  Number(form.minAnnotators),
          status:         form.status,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to update job");
      }

      toast.success("Job updated");
      navigate(-1);
    } catch (err) {
      toast.error(err.message || "Failed to update job");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass  = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  if (loading || !form) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="space-y-3 max-w-2xl animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", projectTitle || "Project", "Jobs", form.title, "Edit"]} />
      <PageHeader title="Edit Job" description="Update job settings and labels." />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">

        {/* Job details */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Job Details</p>

          <Field label="Title" required>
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
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Task Type" required>
              <select value={form.taskType} onChange={(e) => set("taskType", e.target.value)} className={selectClass}>
                {TASK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>

            <Field label="Media Type" required>
              <select value={form.mediaType} onChange={(e) => set("mediaType", e.target.value)} className={selectClass}>
                {MEDIA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Annotation Type" required>
              <select value={form.annotationType} onChange={(e) => set("annotationType", e.target.value)} className={selectClass}>
                {ANNOTATION_TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
              </select>
            </Field>

            <Field label="Status">
              <select value={form.status} onChange={(e) => set("status", e.target.value)} className={selectClass}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Min Annotators">
            <input
              type="number"
              min={1}
              value={form.minAnnotators}
              onChange={(e) => set("minAnnotators", e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        {/* Labels */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Labels</p>

          <div className="flex gap-2">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={handleLabelKeyDown}
              placeholder="Add a label and press Enter…"
              className={`${inputClass} flex-1`}
            />
            <button
              type="button"
              onClick={addLabel}
              className="px-4 h-10 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors shrink-0"
            >
              Add
            </button>
          </div>

          {form.labels.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.labels.map((label) => (
                <span key={label} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs text-primary">
                  {label}
                  <button type="button" onClick={() => removeLabel(label)} className="hover:text-red-400 transition-colors">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Instructions</p>
          <Field label="Annotator Instructions">
            <textarea
              value={form.instructions}
              onChange={(e) => set("instructions", e.target.value)}
              rows={4}
              placeholder="Detailed instructions shown to annotators in the workspace…"
              className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors"
            />
          </Field>
        </div>

        {/* Pay range */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Pay Range</p>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min Pay (USD)" required>
              <input
                type="number"
                min={0}
                step={0.01}
                value={form.payMin}
                onChange={(e) => set("payMin", e.target.value)}
                placeholder="0.05"
                className={inputClass}
              />
            </Field>
            <Field label="Max Pay (USD)" required>
              <input
                type="number"
                min={0}
                step={0.01}
                value={form.payMax}
                onChange={(e) => set("payMax", e.target.value)}
                placeholder="0.50"
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        {/* Actions */}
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
            onClick={() => navigate(-1)}
            className="px-6 py-2.5 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* ── Tasks section ── */}
      <div className="max-w-2xl mt-10 space-y-4">
        {/* header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Tasks</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{tasksTotal} task{tasksTotal !== 1 ? "s" : ""}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/admin/jobs/${jobId}/tasks/new`)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="size-3.5" /> Add Task
          </button>
        </div>

        {/* filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search tasks…"
              value={tasksSearch}
              onChange={(e) => {
                setTasksSearch(e.target.value);
                setTasksPage(1);
                fetchTasks({ page: 1, search: e.target.value });
              }}
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-white/10 bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
            />
          </div>
          <select
            value={tasksStatus}
            onChange={(e) => {
              setTasksStatus(e.target.value);
              setTasksPage(1);
              fetchTasks({ page: 1, status: e.target.value });
            }}
            className="h-9 px-3 rounded-lg border border-white/10 bg-card text-xs text-muted-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* table */}
        {tasksLoading && tasks.length === 0 ? (
          <div className="space-y-2 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center py-12 rounded-xl border border-white/10 bg-card/40 text-center">
            <p className="text-sm text-muted-foreground">
              {tasksSearch || tasksStatus ? "No tasks match your filters." : "No tasks yet."}
            </p>
            {!tasksSearch && !tasksStatus && (
              <button
                type="button"
                onClick={() => navigate(`/admin/jobs/${jobId}/tasks/new`)}
                className="mt-3 text-xs text-primary hover:underline"
              >
                Add the first task →
              </button>
            )}
          </div>
        ) : (
          <div className={`rounded-xl border border-white/10 overflow-hidden transition-opacity ${tasksLoading ? "opacity-50 pointer-events-none" : ""}`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/5">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Media</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Priority</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {tasks.map((task) => {
                  const tId = task._id ?? task.id;
                  const statusCls =
                    task.status === "approved"    ? "text-emerald-400 bg-emerald-500/10" :
                    task.status === "submitted"   ? "text-violet-400 bg-violet-500/10"  :
                    task.status === "in_progress" ? "text-blue-400 bg-blue-500/10"      :
                    task.status === "rejected"    ? "text-red-400 bg-red-500/10"        :
                    task.status === "assigned"    ? "text-amber-400 bg-amber-500/10"    :
                                                   "text-zinc-400 bg-zinc-500/10";
                  const priorityCls =
                    task.priority === "high"   ? "text-red-400" :
                    task.priority === "medium" ? "text-amber-400" :
                                                "text-zinc-400";
                  return (
                    <tr key={tId} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground truncate max-w-[180px]">{task.title}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground capitalize hidden sm:table-cell">
                        {task.data?.mediaType ?? "—"}
                      </td>
                      <td className={`px-4 py-3 capitalize text-xs font-medium hidden md:table-cell ${priorityCls}`}>
                        {task.priority ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusCls}`}>
                          {task.status?.replace("_", " ") ?? "pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/tasks/${tId}/edit`)}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                            title="Edit task"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(tId)}
                            disabled={deletingTask === tId}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                            title="Delete task"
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
        {tasksTotalPages > 1 && (
          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-muted-foreground">Page {tasksPage} of {tasksTotalPages}</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => { setTasksPage(tasksPage - 1); fetchTasks({ page: tasksPage - 1 }); }}
                disabled={tasksPage <= 1 || tasksLoading}
                className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => { setTasksPage(tasksPage + 1); fetchTasks({ page: tasksPage + 1 }); }}
                disabled={tasksPage >= tasksTotalPages || tasksLoading}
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
