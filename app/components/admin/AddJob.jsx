import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { X } from "lucide-react";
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
export function AddJob({ onLogout }) {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [labelInput, setLabelInput] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    taskType: "annotation",
    mediaType: "image",
    annotationType: "bbox",
    labels: [],
    instructions: "",
    payMin: "",
    payMax: "",
    minAnnotators: 2,
    status: "draft",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/projects/${projectId}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setProject(d?.project ?? d); });
  }, [projectId]);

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
    if (!form.title.trim())         { toast.error("Job title is required"); return; }
    if (!form.payMin || !form.payMax) { toast.error("Pay range is required"); return; }
    if (Number(form.payMin) > Number(form.payMax)) { toast.error("Min pay cannot exceed max pay"); return; }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/jobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          title: form.title.trim(),
          description: form.description.trim(),
          taskType: form.taskType,
          mediaType: form.mediaType,
          annotationType: form.annotationType,
          labels: form.labels,
          instructions: form.instructions.trim(),
          payRange: { min: Number(form.payMin), max: Number(form.payMax) },
          minAnnotators: Number(form.minAnnotators),
          status: form.status,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create job");
      }

      toast.success("Job created successfully");
      navigate("/admin/projects");
    } catch (err) {
      toast.error(err.message || "Failed to create job");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass  = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", project?.title ?? projectId, "New Job"]} />
      <PageHeader
        title="New Job"
        description={project ? `Creating job for: ${project.title ?? project.name}` : "Define a new annotation job."}
      />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">

        {/* Job details */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Job Details</p>

          <Field label="Title" required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Annotate periapical X-rays for caries"
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              placeholder="Brief overview of what annotators will do…"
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
          <p className="text-xs text-muted-foreground">Define the labels annotators can apply. Press Enter or Add to add each one.</p>

          <div className="flex gap-2">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              onKeyDown={handleLabelKeyDown}
              placeholder="e.g. caries, lesion, root_apex…"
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
            {submitting ? "Creating…" : "Create Job"}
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
