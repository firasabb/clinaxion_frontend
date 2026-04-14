import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Pencil, X, ImageIcon, ChevronRight, RotateCcw } from "lucide-react";
import { apiFetch } from "../../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  assigned:    { label: "Ready",       classes: "text-amber-400 bg-amber-500/10" },
  in_progress: { label: "In Progress", classes: "text-blue-400 bg-blue-500/10" },
  submitted:   { label: "Submitted",   classes: "text-violet-400 bg-violet-500/10" },
  approved:    { label: "Approved",    classes: "text-emerald-400 bg-emerald-500/10" },
  rejected:    { label: "Rejected",    classes: "text-red-400 bg-red-500/10" },
};

/** @param {{ project: object, tasks: object[], userSubmissions: object[] }} props */
export function AnnotatorView({ project, tasks: initialTasks }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [activeTask, setActiveTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");

  const projectId = project._id ?? project.id;

  const handleOpen = async (task) => {
    setActiveTask(task);
    if (task.status === "assigned" || task.status === "rejected") {
      await apiFetch(`${BACKEND()}/api/tasks/${task._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "in_progress" }),
      }).catch(() => null);
      setTasks((prev) =>
        prev.map((t) => t._id === task._id ? { ...t, status: "in_progress" } : t)
      );
    }
  };

  const handleSubmit = async (annotations = []) => {
    if (!activeTask) return;
    setSubmitting(true);

    try {
      const res = await apiFetch(`${BACKEND()}/api/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: activeTask._id,
          project: projectId,
          data: { annotations, submittedAt: new Date().toISOString() },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Submission failed");
      }

      await apiFetch(`${BACKEND()}/api/tasks/${activeTask._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "submitted" }),
      }).catch(() => null);

      setTasks((prev) =>
        prev.map((t) => t._id === activeTask._id ? { ...t, status: "submitted" } : t)
      );
      toast.success("Submitted for QA review");
      setActiveTask(null);
    } catch (err) {
      toast.error(err.message || "Failed to submit — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  const openStatuses = ["assigned", "in_progress", "rejected"];
  const visibleTasks = tasks.filter((t) =>
    filterStatus === "all" ? true : t.status === filterStatus
  );

  const stats = [
    { label: "Assigned",    value: tasks.length,                                            color: "text-foreground" },
    { label: "In Progress", value: tasks.filter((t) => t.status === "in_progress").length,  color: "text-blue-400" },
    { label: "Submitted",   value: tasks.filter((t) => t.status === "submitted").length,    color: "text-violet-400" },
    { label: "Approved",    value: tasks.filter((t) => t.status === "approved").length,     color: "text-emerald-400" },
  ];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-card p-4 text-center">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-card border border-white/10 w-fit">
        {["all", "assigned", "in_progress", "submitted", "approved", "rejected"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
              filterStatus === s ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.replace("_", " ")}
          </button>
        ))}
      </div>

      {/* Task list */}
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <CheckCircle2 className="size-10 text-emerald-400/40 mb-2" />
          <p className="text-sm text-muted-foreground">No tasks assigned yet.</p>
        </div>
      ) : visibleTasks.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <CheckCircle2 className="size-10 text-emerald-400/40 mb-2" />
          <p className="text-sm text-muted-foreground">No tasks in this view.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {visibleTasks.map((task) => {
            const meta = STATUS_META[task.status] ?? STATUS_META.assigned;
            const canOpen = openStatuses.includes(task.status);
            return (
              <div
                key={task._id}
                onClick={() => canOpen && handleOpen(task)}
                className={`flex items-center gap-4 rounded-xl border border-white/10 bg-card px-4 py-3 transition-colors ${
                  canOpen ? "hover:border-primary/30 cursor-pointer" : "opacity-60"
                }`}
              >
                <div className="size-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                  {task.data?.mediaUrl
                    ? <img src={task.data.mediaUrl} alt="" className="size-full object-cover rounded-lg" />
                    : <ImageIcon className="size-5 text-muted-foreground" />}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {task.data?.annotationType?.replace("_", " ") ?? "annotation"} ·{" "}
                    {new Date(task.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                </div>

                <span className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${meta.classes}`}>
                  {meta.label}
                </span>

                {task.status === "rejected" && (
                  <RotateCcw className="size-4 text-red-400 shrink-0" />
                )}
                {canOpen && task.status !== "rejected" && (
                  <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Annotation modal */}
      {activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-card shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div>
                <p className="font-semibold text-foreground">{activeTask.title}</p>
                <p className="text-xs text-muted-foreground capitalize mt-0.5">
                  {activeTask.data?.annotationType?.replace("_", " ") ?? "annotation"}
                  {activeTask.status === "rejected" && " — resubmission"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                className="p-2 rounded-lg hover:bg-white/5 text-muted-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 bg-zinc-950 flex items-center justify-center min-h-64">
              {activeTask.data?.mediaUrl ? (
                <img src={activeTask.data.mediaUrl} alt="task media" className="max-h-80 object-contain" />
              ) : (
                <div className="flex flex-col items-center gap-3 text-muted-foreground/40">
                  <ImageIcon className="size-16" />
                  <p className="text-sm">Image preview not available</p>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-white/10 flex items-center gap-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Pencil className="size-3" />
                Annotation tools will appear here
              </span>
              <div className="flex-1" />
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:bg-white/5 border border-white/10 transition-colors"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSubmit([])}
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-primary to-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? "Submitting…" : "Submit for Review"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
