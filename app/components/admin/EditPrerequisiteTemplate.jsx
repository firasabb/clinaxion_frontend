import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, GripVertical, ChevronDown, ChevronUp } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const TYPE_OPTIONS = [
  { value: "document_sign", label: "Document Sign" },
  { value: "quiz",          label: "Quiz" },
  { value: "consent_form",  label: "Consent Form" },
];

const TYPE_BADGE = {
  document_sign: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  quiz:          "text-violet-400 bg-violet-500/10 border-violet-500/20",
  consent_form:  "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
};

const inputClass    = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
const selectClass   = `${inputClass} cursor-pointer`;
const sectionClass  = "rounded-xl border border-white/10 bg-card p-6 space-y-5";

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

/** Inline form for creating/editing a prerequisite */
function PrereqForm({ jobs, initial, onSave, onCancel }) {
  const blank = { title: "", type: "document_sign", description: "", jobId: "", order: 0, required: true, config: "{}" };
  const [form, setForm] = useState(initial ?? blank);
  const [saving, setSaving] = useState(false);
  const [configErr, setConfigErr] = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    let config = {};
    if (form.config.trim()) {
      try { config = JSON.parse(form.config); }
      catch { setConfigErr("Invalid JSON"); return; }
    }
    setConfigErr("");
    setSaving(true);
    try {
      await onSave({ ...form, title: form.title.trim(), description: form.description.trim(), config });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Title" required>
          <input type="text" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Sign HIPAA Form" className={inputClass} />
        </Field>
        <Field label="Type" required>
          <select value={form.type} onChange={(e) => set("type", e.target.value)} className={selectClass}>
            {TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Description">
        <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="What does the user need to do?" className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors" />
      </Field>

      <div className="grid grid-cols-3 gap-4">
        <Field label="Assign to Job" required>
          <select value={form.jobId ?? ""} onChange={(e) => set("jobId", e.target.value)} className={selectClass}>
            <option value="">Select a job…</option>
            {jobs.map((j) => {
              const id = j._id ?? j.id;
              return <option key={id} value={id}>{j.title ?? id}</option>;
            })}
          </select>
        </Field>
        <Field label="Order">
          <input type="number" min={0} value={form.order} onChange={(e) => set("order", Number(e.target.value))} className={inputClass} />
        </Field>
        <Field label="Required">
          <select value={form.required ? "true" : "false"} onChange={(e) => set("required", e.target.value === "true")} className={selectClass}>
            <option value="true">Required</option>
            <option value="false">Optional</option>
          </select>
        </Field>
      </div>

      <Field label="Config (JSON)">
        <textarea
          value={form.config}
          onChange={(e) => { set("config", e.target.value); setConfigErr(""); }}
          rows={4}
          placeholder={`{\n  "documentUrl": "https://..."\n}`}
          className={`w-full px-3 py-2 rounded-lg border ${configErr ? "border-red-500/50" : "border-white/10"} bg-card text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors`}
        />
        {configErr && <p className="text-xs text-red-400">{configErr}</p>}
      </Field>

      <div className="flex items-center gap-3 pt-1">
        <button type="button" onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity">
          {saving && <Loader2 className="size-3.5 animate-spin" />}
          {saving ? "Saving…" : "Save Prerequisite"}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
          Cancel
        </button>
      </div>
    </div>
  );
}

/** @param {{ onLogout: () => void }} props */
export function EditPrerequisiteTemplate({ onLogout }) {
  const navigate = useNavigate();
  const { templateId } = useParams();

  const [loading, setLoading]   = useState(true);
  const [form, setForm]         = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [configErr, setConfigErr]   = useState("");

  const [prereqs, setPrereqs]     = useState([]);
  const [preLoading, setPreLoading] = useState(false);
  const [jobs, setJobs]             = useState([]);
  const [showAddForm, setShowAddForm]   = useState(false);
  const [editingId, setEditingId]       = useState(null);
  const [deletingId, setDeletingId]     = useState(null);
  const [expandedId, setExpandedId]     = useState(null);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      apiFetch(`${BACKEND()}/api/admin/prerequisites/templates/${templateId}`)
        .then((r) => r.ok ? r.json() : Promise.reject()),
      apiFetch(`${BACKEND()}/api/admin/jobs?limit=200`)
        .then((r) => r.ok ? r.json() : {})
        .then((d) => Array.isArray(d) ? d : (d?.data ?? d?.jobs ?? [])),
    ])
      .then(([tData, jobList]) => {
        const t = tData?.template ?? tData;
        setForm({
          title:       t.title ?? "",
          type:        t.type  ?? "document_sign",
          description: t.description ?? "",
          config:      typeof t.config === "object" ? JSON.stringify(t.config, null, 2) : (t.config ?? "{}"),
        });
        setJobs(jobList);
      })
      .catch(() => { toast.error("Failed to load template"); navigate(-1); })
      .finally(() => setLoading(false));
  }, [templateId, navigate]);

  // ── Fetch prerequisites for this template ─────────────────────────────────
  const fetchPrereqs = useCallback(async () => {
    setPreLoading(true);
    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/prerequisites/template/${templateId}?page=1&limit=100`);
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : (data?.data ?? data?.prerequisites ?? []);
      setPrereqs(list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch {
      toast.error("Failed to load prerequisites");
    } finally {
      setPreLoading(false);
    }
  }, [templateId]);

  useEffect(() => { fetchPrereqs(); }, [fetchPrereqs]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  // ── Save template ─────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    let config = {};
    if (form.config?.trim()) {
      try { config = JSON.parse(form.config); }
      catch { setConfigErr("Invalid JSON"); return; }
    }
    setConfigErr("");
    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/templates/${templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title.trim(), type: form.type, description: form.description.trim(), config }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to save");
      }
      toast.success("Template saved");
    } catch (err) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Create prerequisite ───────────────────────────────────────────────────
  const handleCreatePrereq = async (data) => {
    if (!data.jobId) { toast.error("A job must be selected to create a prerequisite"); return; }
    const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/jobs/${data.jobId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        templateId,
        type:        data.type,
        title:       data.title,
        description: data.description,
        order:       data.order,
        required:    data.required,
        config:      data.config,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? "Failed to create prerequisite");
    }
    toast.success("Prerequisite created");
    setShowAddForm(false);
    fetchPrereqs();
  };

  // ── Update prerequisite ───────────────────────────────────────────────────
  const handleUpdatePrereq = async (id, data) => {
    const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId:       data.jobId || null,
        type:        data.type,
        title:       data.title,
        description: data.description,
        order:       data.order,
        required:    data.required,
        config:      data.config,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? "Failed to update prerequisite");
    }
    toast.success("Prerequisite updated");
    setEditingId(null);
    fetchPrereqs();
  };

  // ── Delete prerequisite ───────────────────────────────────────────────────
  const handleDeletePrereq = async (id) => {
    if (!confirm("Delete this prerequisite?")) return;
    setDeletingId(id);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Prerequisite deleted");
      fetchPrereqs();
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading || !form) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="space-y-3 max-w-2xl animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />)}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Prerequisites", form.title || "Template", "Edit"]} />
      <PageHeader title="Edit Template" description="Update template details and manage its prerequisites." />

      <div className="max-w-2xl space-y-6">

        {/* ── Template form ── */}
        <form onSubmit={handleSubmit} className={sectionClass}>
          <p className="text-sm font-semibold text-foreground">Template Details</p>

          <Field label="Title" required>
            <input type="text" value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
          </Field>

          <Field label="Type" required>
            <select value={form.type} onChange={(e) => set("type", e.target.value)} className={selectClass}>
              {TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>

          <Field label="Description">
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors" />
          </Field>

          <Field label="Default Config (JSON)">
            <textarea
              value={form.config}
              onChange={(e) => { set("config", e.target.value); setConfigErr(""); }}
              rows={5}
              placeholder={`{\n  "documentUrl": "https://..."\n}`}
              className={`w-full px-3 py-2 rounded-lg border ${configErr ? "border-red-500/50" : "border-white/10"} bg-card text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors`}
            />
            {configErr && <p className="text-xs text-red-400">{configErr}</p>}
          </Field>

          <div className="flex items-center gap-3 pt-1">
            <button type="submit" disabled={submitting} className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
              {submitting ? "Saving…" : "Save Changes"}
            </button>
            <button type="button" onClick={() => navigate(-1)} className="px-6 py-2.5 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
              Cancel
            </button>
          </div>
        </form>

        {/* ── Prerequisites ── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">
              Prerequisites
              {prereqs.length > 0 && (
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-white/10 text-muted-foreground font-normal">{prereqs.length}</span>
              )}
            </p>
            {!showAddForm && (
              <button
                type="button"
                onClick={() => { setShowAddForm(true); setEditingId(null); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
              >
                <Plus className="size-3.5" />
                Add Prerequisite
              </button>
            )}
          </div>

          {showAddForm && (
            <PrereqForm
              jobs={jobs}
              onSave={handleCreatePrereq}
              onCancel={() => setShowAddForm(false)}
            />
          )}

          {preLoading ? (
            <div className="space-y-2 animate-pulse">
              {Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-card border border-white/10" />)}
            </div>
          ) : prereqs.length === 0 && !showAddForm ? (
            <div className="flex flex-col items-center py-12 text-center rounded-xl border border-dashed border-white/10">
              <p className="text-sm text-muted-foreground">No prerequisites yet.</p>
              <button type="button" onClick={() => setShowAddForm(true)} className="text-xs text-primary hover:underline mt-1">Add the first one</button>
            </div>
          ) : (
            <div className="space-y-2">
              {prereqs.map((p) => {
                const id       = p._id ?? p.id;
                const badgeCls = TYPE_BADGE[p.type] ?? "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
                const jobTitle = typeof p.jobId === "object" ? (p.jobId?.title ?? "Job") : (jobs.find((j) => (j._id ?? j.id) === p.jobId)?.title ?? (p.jobId || null));
                const isEditing = editingId === id;
                const isExpanded = expandedId === id;

                if (isEditing) {
                  return (
                    <PrereqForm
                      key={id}
                      jobs={jobs}
                      initial={{
                        title:       p.title,
                        type:        p.type,
                        description: p.description ?? "",
                        jobId:       typeof p.jobId === "object" ? (p.jobId?._id ?? "") : (p.jobId ?? ""),
                        order:       p.order ?? 0,
                        required:    p.required !== false,
                        config:      typeof p.config === "object" ? JSON.stringify(p.config, null, 2) : (p.config ?? "{}"),
                      }}
                      onSave={(data) => handleUpdatePrereq(id, data)}
                      onCancel={() => setEditingId(null)}
                    />
                  );
                }

                return (
                  <div key={id} className="rounded-xl border border-white/10 bg-card overflow-hidden">
                    <div className="flex items-center gap-3 px-4 py-3">
                      <GripVertical className="size-4 text-white/20 shrink-0" />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium text-foreground">{p.title}</p>
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${badgeCls}`}>
                            {TYPE_OPTIONS.find((t) => t.value === p.type)?.label ?? p.type}
                          </span>
                          {p.required !== false && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full text-amber-400 bg-amber-500/10">Required</span>
                          )}
                          {jobTitle && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full text-zinc-400 bg-zinc-500/10 truncate max-w-[160px]">
                              {jobTitle}
                            </span>
                          )}
                        </div>
                        {p.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : id)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          title="Toggle config"
                        >
                          {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEditingId(id); setShowAddForm(false); setExpandedId(null); }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          title="Edit"
                        >
                          <svg viewBox="0 0 16 16" className="size-4 fill-current"><path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287.645 2.253 2.253.645 6.286-6.286Z"/></svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePrereq(id)}
                          disabled={deletingId === id}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          title="Delete"
                        >
                          {deletingId === id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && p.config && Object.keys(p.config).length > 0 && (
                      <div className="border-t border-white/10 px-4 py-3 bg-black/20">
                        <p className="text-[11px] text-muted-foreground font-medium mb-1.5 uppercase tracking-wide">Config</p>
                        <pre className="text-xs text-foreground/70 font-mono whitespace-pre-wrap break-all">
                          {JSON.stringify(p.config, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
