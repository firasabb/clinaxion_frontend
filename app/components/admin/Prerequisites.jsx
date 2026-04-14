import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search, FileText, ClipboardCheck, FileSignature, ChevronLeft, ChevronRight } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const TYPE_META = {
  document_sign: { label: "Document Sign",  icon: FileSignature, classes: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
  quiz:          { label: "Quiz",            icon: ClipboardCheck, classes: "text-violet-400 bg-violet-500/10 border-violet-500/20" },
  consent_form:  { label: "Consent Form",   icon: FileText,       classes: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
};

const TYPE_OPTIONS = [
  { value: "document_sign", label: "Document Sign" },
  { value: "quiz",          label: "Quiz" },
  { value: "consent_form",  label: "Consent Form" },
];

const inputClass  = "w-full h-10 px-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";
const selectClass = `${inputClass} cursor-pointer`;

/** Inline create-template modal */
function CreateTemplateModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ title: "", type: "document_sign", description: "" });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    setSaving(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title.trim(), type: form.type, description: form.description.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to create template");
      }
      const data = await res.json().catch(() => ({}));
      toast.success("Template created");
      onCreate(data?.template ?? data);
    } catch (err) {
      toast.error(err.message || "Failed to create template");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h3 className="text-sm font-semibold text-foreground">New Prerequisite Template</h3>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">×</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Title <span className="text-red-400">*</span></label>
            <input type="text" value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. HIPAA Consent" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Type <span className="text-red-400">*</span></label>
            <select value={form.type} onChange={(e) => set("type", e.target.value)} className={selectClass}>
              {TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Description</label>
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="Optional description…" className="w-full px-3 py-2 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors" />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
              {saving ? "Creating…" : "Create Template"}
            </button>
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** @param {{ onLogout: () => void }} props */
export function Prerequisites({ onLogout }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("templates");

  // ── Templates state ───────────────────────────────────────────────────────
  const [templates, setTemplates]       = useState([]);
  const [tmplTotal, setTmplTotal]       = useState(0);
  const [tmplPage, setTmplPage]         = useState(1);
  const [tmplPages, setTmplPages]       = useState(1);
  const [tmplSearch, setTmplSearch]     = useState("");
  const [tmplLoading, setTmplLoading]   = useState(false);
  const [showCreate, setShowCreate]     = useState(false);
  const [deletingTmpl, setDeletingTmpl] = useState(null);

  // ── Prerequisites state ───────────────────────────────────────────────────
  const [prereqs, setPrereqs]           = useState([]);
  const [preTotal, setPreTotal]         = useState(0);
  const [prePage, setPrePage]           = useState(1);
  const [prePages, setPrePages]         = useState(1);
  const [preSearch, setPreSearch]       = useState("");
  const [preTypeFilter, setPreTypeFilter] = useState("");
  const [preLoading, setPreLoading]     = useState(false);
  const [deletingPre, setDeletingPre]   = useState(null);

  // ── Fetch templates ───────────────────────────────────────────────────────
  const fetchTemplates = useCallback(async (opts = {}) => {
    const p = opts.page ?? tmplPage;
    const q = opts.search ?? tmplSearch;
    setTmplLoading(true);
    const params = new URLSearchParams({ page: p, limit: 20 });
    if (q) params.set("search", q);
    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/prerequisites/templates?${params}`);
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : (data?.data ?? data?.templates ?? []);
      setTemplates(list);
      setTmplTotal(data?.total ?? list.length);
      setTmplPages(data?.totalPages ?? 1);
      setTmplPage(data?.page ?? p);
    } catch {
      toast.error("Failed to load templates");
    } finally {
      setTmplLoading(false);
    }
  }, [tmplPage, tmplSearch]);

  // ── Fetch prerequisites ───────────────────────────────────────────────────
  const fetchPrereqs = useCallback(async (opts = {}) => {
    const p    = opts.page   ?? prePage;
    const q    = opts.search ?? preSearch;
    const type = opts.type   ?? preTypeFilter;
    setPreLoading(true);
    const params = new URLSearchParams({ page: p, limit: 20 });
    if (q)    params.set("search", q);
    if (type) params.set("type", type);
    try {
      const res  = await apiFetch(`${BACKEND()}/api/admin/prerequisites?${params}`);
      const data = await res.json().catch(() => ({}));
      const list = Array.isArray(data) ? data : (data?.data ?? data?.prerequisites ?? []);
      setPrereqs(list);
      setPreTotal(data?.total ?? list.length);
      setPrePages(data?.totalPages ?? 1);
      setPrePage(data?.page ?? p);
    } catch {
      toast.error("Failed to load prerequisites");
    } finally {
      setPreLoading(false);
    }
  }, [prePage, preSearch, preTypeFilter]);

  useEffect(() => { fetchTemplates({ page: 1 }); }, []); // eslint-disable-line
  useEffect(() => {
    if (activeTab === "prerequisites") fetchPrereqs({ page: 1 });
  }, [activeTab]); // eslint-disable-line

  // ── Delete template ───────────────────────────────────────────────────────
  const handleDeleteTemplate = async (id) => {
    if (!confirm("Delete this template? Any prerequisites linked to it will lose their template reference.")) return;
    setDeletingTmpl(id);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/templates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Template deleted");
      fetchTemplates({ page: tmplPage });
    } catch {
      toast.error("Failed to delete template");
    } finally {
      setDeletingTmpl(null);
    }
  };

  // ── Delete prerequisite ───────────────────────────────────────────────────
  const handleDeletePrereq = async (id) => {
    if (!confirm("Delete this prerequisite?")) return;
    setDeletingPre(id);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/prerequisites/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Prerequisite deleted");
      fetchPrereqs({ page: prePage });
    } catch {
      toast.error("Failed to delete prerequisite");
    } finally {
      setDeletingPre(null);
    }
  };

  const handleTmplSearch = (q) => {
    setTmplSearch(q);
    fetchTemplates({ page: 1, search: q });
  };

  const handlePreSearch = (q) => {
    setPreSearch(q);
    fetchPrereqs({ page: 1, search: q });
  };

  const handlePreTypeFilter = (type) => {
    setPreTypeFilter(type);
    fetchPrereqs({ page: 1, type });
  };

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Prerequisites"]} />
      <PageHeader title="Prerequisites" description="Manage prerequisite templates and job prerequisites." />

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-card border border-white/10 w-fit mb-6">
        {[["templates", "Templates"], ["prerequisites", "Prerequisites"]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === key ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Templates tab ─────────────────────────────────────────────────── */}
      {activeTab === "templates" && (
        <div className="space-y-4 max-w-4xl">
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search templates…"
                value={tmplSearch}
                onChange={(e) => handleTmplSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 h-9 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
            >
              <Plus className="size-4" />
              New Template
            </button>
          </div>

          {tmplLoading ? (
            <div className="space-y-2 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-card border border-white/10" />)}
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center rounded-xl border border-white/10 bg-card/40">
              <FileText className="size-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No templates yet. Create your first one.</p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Title</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Type</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Description</th>
                      <th className="px-4 py-3 w-24" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {templates.map((t) => {
                      const id   = t._id ?? t.id;
                      const meta = TYPE_META[t.type] ?? TYPE_META.document_sign;
                      const Icon = meta.icon;
                      return (
                        <tr key={id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`size-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.classes}`}>
                                <Icon className="size-4" />
                              </div>
                              <p className="font-medium text-foreground">{t.title}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${meta.classes}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <p className="text-xs text-muted-foreground truncate max-w-[240px]">{t.description || "—"}</p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/prerequisites/templates/${id}/edit`)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                                title="Edit template"
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTemplate(id)}
                                disabled={deletingTmpl === id}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                                title="Delete template"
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

              {tmplPages > 1 && (
                <div className="flex items-center justify-between pt-1">
                  <p className="text-xs text-muted-foreground">Page {tmplPage} of {tmplPages} · {tmplTotal} total</p>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setTmplPage(tmplPage - 1); fetchTemplates({ page: tmplPage - 1 }); }} disabled={tmplPage <= 1 || tmplLoading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30">
                      <ChevronLeft className="size-4" />
                    </button>
                    <button type="button" onClick={() => { setTmplPage(tmplPage + 1); fetchTemplates({ page: tmplPage + 1 }); }} disabled={tmplPage >= tmplPages || tmplLoading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30">
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Prerequisites tab ──────────────────────────────────────────────── */}
      {activeTab === "prerequisites" && (
        <div className="space-y-4 max-w-4xl">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search prerequisites…"
                value={preSearch}
                onChange={(e) => handlePreSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>
            <select
              value={preTypeFilter}
              onChange={(e) => handlePreTypeFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-white/10 bg-card text-sm text-muted-foreground focus:outline-none focus:border-primary/50 cursor-pointer transition-colors"
            >
              <option value="">All types</option>
              {TYPE_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>

          {preLoading ? (
            <div className="space-y-2 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-card border border-white/10" />)}
            </div>
          ) : prereqs.length === 0 ? (
            <div className="flex flex-col items-center py-20 text-center rounded-xl border border-white/10 bg-card/40">
              <ClipboardCheck className="size-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No prerequisites found.</p>
              <p className="text-xs text-muted-foreground mt-1">Create prerequisites from within a template's edit page.</p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-white/10 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Title</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Type</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Job</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Order</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Required</th>
                      <th className="px-4 py-3 w-16" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {prereqs.map((p) => {
                      const id   = p._id ?? p.id;
                      const meta = TYPE_META[p.type] ?? TYPE_META.document_sign;
                      const Icon = meta.icon;
                      const jobTitle = typeof p.jobId === "object" ? (p.jobId?.title ?? p.jobId?._id) : p.jobId;
                      return (
                        <tr key={id} className="hover:bg-white/5 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`size-8 rounded-lg border flex items-center justify-center shrink-0 ${meta.classes}`}>
                                <Icon className="size-4" />
                              </div>
                              <p className="font-medium text-foreground">{p.title}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 hidden sm:table-cell">
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${meta.classes}`}>{meta.label}</span>
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <p className="text-xs text-muted-foreground truncate max-w-[160px]">{jobTitle ?? "—"}</p>
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell">
                            <p className="text-xs text-muted-foreground">{p.order ?? 0}</p>
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${p.required !== false ? "text-amber-400 bg-amber-500/10" : "text-zinc-500 bg-zinc-500/10"}`}>
                              {p.required !== false ? "Required" : "Optional"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeletePrereq(id)}
                              disabled={deletingPre === id}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                              title="Delete prerequisite"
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

              {prePages > 1 && (
                <div className="flex items-center justify-between pt-1">
                  <p className="text-xs text-muted-foreground">Page {prePage} of {prePages} · {preTotal} total</p>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setPrePage(prePage - 1); fetchPrereqs({ page: prePage - 1 }); }} disabled={prePage <= 1 || preLoading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30">
                      <ChevronLeft className="size-4" />
                    </button>
                    <button type="button" onClick={() => { setPrePage(prePage + 1); fetchPrereqs({ page: prePage + 1 }); }} disabled={prePage >= prePages || preLoading} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground disabled:opacity-30">
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {showCreate && (
        <CreateTemplateModal
          onClose={() => setShowCreate(false)}
          onCreate={(tmpl) => {
            setShowCreate(false);
            const id = tmpl?._id ?? tmpl?.id;
            if (id) navigate(`/admin/prerequisites/templates/${id}/edit`);
            else fetchTemplates({ page: 1 });
          }}
        />
      )}
    </AdminLayout>
  );
}
