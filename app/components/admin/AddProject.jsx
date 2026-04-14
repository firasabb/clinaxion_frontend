import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const ANNOTATION_TYPES = ["bbox", "polygon", "classification", "landmark", "segmentation", "free_text"];
const SPECIALTIES = ["Dentistry", "Radiology", "Ophthalmology", "Pathology", "Neurology", "Cardiology", "Oncology", "General"];

const ROLES = [
  { value: "data_collector",  label: "Data Collector" },
  { value: "data_annotator",  label: "Data Annotator" },
  { value: "qa",              label: "QA Reviewer" },
  { value: "moderator",       label: "Moderator" },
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
export function AddProject({ onLogout }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    specialty: "",
    annotationType: "",
    status: "active",
    deadline: "",
    maxAnnotators: "",
    rolesNeeded: [],
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const toggleRole = (role) => {
    set("rolesNeeded", form.rolesNeeded.includes(role)
      ? form.rolesNeeded.filter((r) => r !== role)
      : [...form.rolesNeeded, role]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Project name is required"); return; }
    if (!form.annotationType) { toast.error("Annotation type is required"); return; }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          specialty: form.specialty,
          annotationType: form.annotationType,
          status: form.status,
          deadline: form.deadline || null,
          maxAnnotators: form.maxAnnotators ? Number(form.maxAnnotators) : undefined,
          rolesNeeded: form.rolesNeeded,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create project");
      }

      toast.success("Project created successfully");
      navigate("/admin/projects");
    } catch (err) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
  const selectClass = `${inputClass} cursor-pointer`;

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Projects", "New Project"]} />
      <PageHeader
        title="New Project"
        description="Create a new annotation or data collection project."
      />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {/* Basic info */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Project Details</p>

          <Field label="Project Name" required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Dental X-ray Caries Detection"
              className={inputClass}
            />
          </Field>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={3}
              placeholder="Describe the project scope and goals…"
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

        {/* Roles needed */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Roles Needed</p>
          <p className="text-xs text-muted-foreground">Select which roles will work on this project.</p>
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

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting ? "Creating…" : "Create Project"}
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
