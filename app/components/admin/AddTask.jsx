import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const TASK_TYPES = ["annotation", "collection", "review", "classification"];
const MEDIA_TYPES = ["image", "dicom", "video", "document"];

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
export function AddTask({ onLogout }) {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    title: "",
    description: "",
    type: "annotation",
    assignedTo: "",
    mediaType: "image",
    mediaUrl: "",
    annotationType: "",
    priority: "medium",
    dueDate: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Load project info and user list in parallel
    Promise.all([
      apiFetch(`${BACKEND()}/api/admin/projects/${projectId}`)
        .then((r) => r.ok ? r.json() : null),
      apiFetch(`${BACKEND()}/api/admin/users?role=data_annotator,data_collector,qa`)
        .then((r) => r.ok ? r.json() : [])
        .then((d) => Array.isArray(d) ? d : d?.users ?? []),
    ]).then(([proj, userList]) => {
      if (proj) setProject(proj);
      setUsers(userList);
    });
  }, [projectId]);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Task title is required"); return; }
    if (!form.type) { toast.error("Task type is required"); return; }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: projectId,
          title: form.title.trim(),
          description: form.description.trim(),
          type: form.type,
          assignedTo: form.assignedTo || undefined,
          priority: form.priority,
          dueDate: form.dueDate || null,
          data: {
            mediaType: form.mediaType,
            mediaUrl: form.mediaUrl.trim() || undefined,
            annotationType: form.annotationType || undefined,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create task");
      }

      toast.success("Task created successfully");
      navigate(`/admin/projects`);
    } catch (err) {
      toast.error(err.message || "Failed to create task");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", project?.name ?? projectId, "New Task"]} />
      <PageHeader
        title="Add Task"
        description={project ? `Adding task to: ${project.name}` : "Create a new task."}
      />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {/* Task details */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Task Details</p>

          <Field label="Task Title" required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Annotate periapical X-ray 001"
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              placeholder="Additional instructions for the assignee…"
              className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors"
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Task Type" required>
              <select value={form.type} onChange={(e) => set("type", e.target.value)} className={selectClass}>
                {TASK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>

            <Field label="Priority">
              <select value={form.priority} onChange={(e) => set("priority", e.target.value)} className={selectClass}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Assign To">
              <select value={form.assignedTo} onChange={(e) => set("assignedTo", e.target.value)} className={selectClass}>
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id ?? u.id} value={u._id ?? u.id}>
                    {u.name ?? u.username ?? u.email}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Due Date">
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => set("dueDate", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>

        {/* Media */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Media & Annotation</p>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Media Type">
              <select value={form.mediaType} onChange={(e) => set("mediaType", e.target.value)} className={selectClass}>
                {MEDIA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>

            <Field label="Annotation Type">
              <input
                type="text"
                value={form.annotationType}
                onChange={(e) => set("annotationType", e.target.value)}
                placeholder="e.g. bbox, polygon"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Media URL">
            <input
              type="url"
              value={form.mediaUrl}
              onChange={(e) => set("mediaUrl", e.target.value)}
              placeholder="https://…"
              className={inputClass}
            />
          </Field>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? "Creating…" : "Create Task"}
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
    </AdminLayout>
  );
}
