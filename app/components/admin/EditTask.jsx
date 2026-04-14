import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { X, Search, Loader2 } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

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
export function EditTask({ onLogout }) {
  const navigate   = useNavigate();
  const { taskId } = useParams();

  const [loading, setLoading]   = useState(true);
  const [form, setForm]         = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [allUsers, setAllUsers]     = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [assigning, setAssigning]   = useState(null); // userId currently being toggled
  const originalAssigned            = useRef([]);

  useEffect(() => {
    Promise.all([
      apiFetch(`${BACKEND()}/api/admin/tasks/${taskId}`)
        .then((r) => r.ok ? r.json() : Promise.reject()),
      apiFetch(`${BACKEND()}/api/admin/users`)
        .then((r) => r.ok ? r.json() : {})
        .then((d) => Array.isArray(d) ? d : d?.data ?? d?.users ?? []),
    ])
      .then(([taskData, userList]) => {
        const t   = taskData?.task ?? taskData;
        const job = t.job ?? t.jobId;
        setJobTitle(typeof job === "object" ? (job.title ?? "") : "");

        // assignedTo is an array of user objects or ids
        const assignedIds = (Array.isArray(t.assignedTo) ? t.assignedTo : []).map((u) =>
          typeof u === "object" ? (u._id ?? u.id) : u
        );
        originalAssigned.current = assignedIds;

        setForm({
          title:       t.title ?? "",
          description: t.description ?? "",
          priority:    t.priority ?? "medium",
          status:      t.status ?? "open",
          deadline:    t.deadline ? t.deadline.slice(0, 10) : "",
          payMin:      t.payRange?.min ?? "",
          payMax:      t.payRange?.max ?? "",
          assignedTo:  assignedIds,
          data:        t.data ?? null,
        });
        setAllUsers(userList);
      })
      .catch(() => { toast.error("Failed to load task"); navigate(-1); })
      .finally(() => setLoading(false));
  }, [taskId, navigate]);

  const set = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  // ── Assignee management — calls API immediately on toggle ────────────────
  const callAssign = async (userId) => {
    setAssigning(userId);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/tasks/${taskId}/assign`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error();
      return true;
    } catch {
      toast.error("Failed to update assignment");
      return false;
    } finally {
      setAssigning(null);
    }
  };

  const toggleAssignee = async (userId) => {
    const isAssigned = form.assignedTo.includes(userId);
    const ok = await callAssign(userId);
    if (!ok) return;
    set("assignedTo", isAssigned
      ? form.assignedTo.filter((id) => id !== userId)
      : [...form.assignedTo, userId]
    );
  };

  const removeAssignee = async (userId) => {
    const ok = await callAssign(userId);
    if (!ok) return;
    set("assignedTo", form.assignedTo.filter((id) => id !== userId));
  };

  const getUserLabel = (userId) => {
    const u = allUsers.find((u) => (u._id ?? u.id) === userId);
    return u ? (u.name ?? u.username ?? u.email) : userId;
  };

  const filteredUsers = allUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    return !q || (u.name ?? u.username ?? u.email ?? "").toLowerCase().includes(q);
  });

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Task title is required"); return; }
    if (form.payMin !== "" && form.payMax !== "" && Number(form.payMin) > Number(form.payMax)) {
      toast.error("Min pay cannot exceed max pay"); return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:       form.title.trim(),
          description: form.description.trim(),
          priority:    form.priority,
          status:      form.status,
          deadline:    form.deadline || null,
          payRange: {
            min: form.payMin !== "" ? Number(form.payMin) : null,
            max: form.payMax !== "" ? Number(form.payMax) : null,
          },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to update task");
      }

      toast.success("Task updated");
      navigate(-1);
    } catch (err) {
      toast.error(err.message || "Failed to update task");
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
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Jobs", jobTitle || "Job", "Tasks", form.title, "Edit"]} />
      <PageHeader title="Edit Task" description="Update task details, assignment, and pay." />

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">

        {/* ── Details ── */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-5">
          <p className="text-sm font-semibold text-foreground">Task Details</p>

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
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => set("priority", e.target.value)} className={selectClass}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </Field>

            <Field label="Status">
              <select value={form.status} onChange={(e) => set("status", e.target.value)} className={selectClass}>
                <option value="open">Open</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </Field>
          </div>

          <Field label="Deadline">
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        {/* ── Pay range ── */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <p className="text-sm font-semibold text-foreground">Pay Range</p>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Min Pay (USD)">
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
            <Field label="Max Pay (USD)">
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

        {/* ── Assignees ── */}
        <div className="rounded-xl border border-white/10 bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">Assigned Members</p>
            <span className="text-xs text-muted-foreground">{form.assignedTo.length} assigned</span>
          </div>

          {/* Selected chips */}
          {form.assignedTo.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.assignedTo.map((userId) => (
                <span
                  key={userId}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs text-primary"
                >
                  {assigning === userId
                    ? <Loader2 className="size-3 animate-spin" />
                    : getUserLabel(userId)
                  }
                  <button
                    type="button"
                    onClick={() => removeAssignee(userId)}
                    disabled={assigning === userId}
                    className="hover:text-red-400 transition-colors disabled:opacity-50"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* User search + list */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder="Search users to assign…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/10 bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
              />
            </div>

            <div className="max-h-48 overflow-y-auto rounded-lg border border-white/10 divide-y divide-white/5">
              {filteredUsers.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">No users found</p>
              ) : (
                filteredUsers.map((u) => {
                  const uid     = u._id ?? u.id;
                  const label   = u.name ?? u.username ?? u.email ?? uid;
                  const checked = form.assignedTo.includes(uid);
                  return (
                    <label
                      key={uid}
                      className={`flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-white/5 ${checked ? "bg-primary/5" : ""} ${assigning === uid ? "opacity-60 pointer-events-none" : "cursor-pointer"}`}
                    >
                      <span
                        className="size-4 rounded border flex items-center justify-center shrink-0 transition-colors"
                        style={checked
                          ? { background: "var(--color-primary, #8b5cf6)", borderColor: "var(--color-primary, #8b5cf6)" }
                          : { borderColor: "rgba(255,255,255,0.2)" }
                        }
                      >
                        {assigning === uid
                          ? <Loader2 className="size-2.5 animate-spin text-white" />
                          : checked && (
                            <svg viewBox="0 0 10 10" className="size-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="1.5,5 4,7.5 8.5,2.5" />
                            </svg>
                          )
                        }
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() => toggleAssignee(uid)}
                      />
                      <div className="min-w-0">
                        <p className="text-sm text-foreground truncate">{label}</p>
                        {u.email && u.name && (
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        )}
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* ── Actions ── */}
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
    </AdminLayout>
  );
}
