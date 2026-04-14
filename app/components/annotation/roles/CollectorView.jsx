import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { CloudUpload, File, Trash2, CheckCircle2, XCircle, Clock, ImageIcon, RotateCcw } from "lucide-react";
import { apiFetch } from "../../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:     { label: "Not Assigned",    icon: Clock,        classes: "text-zinc-400 bg-zinc-500/10" },
  assigned:    { label: "Ready to Upload", icon: Clock,        classes: "text-amber-400 bg-amber-500/10" },
  in_progress: { label: "Uploading",       icon: Clock,        classes: "text-blue-400 bg-blue-500/10" },
  submitted:   { label: "Under Review",    icon: Clock,        classes: "text-violet-400 bg-violet-500/10" },
  approved:    { label: "Approved",        icon: CheckCircle2, classes: "text-emerald-400 bg-emerald-500/10" },
  rejected:    { label: "Rejected",        icon: XCircle,      classes: "text-red-400 bg-red-500/10" },
};

/** @param {{ project: object, tasks: object[], userSubmissions: object[] }} props */
export function CollectorView({ project, tasks: initialTasks }) {
  const [tasks, setTasks] = useState(initialTasks);
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  const projectId = project._id ?? project.id;

  const handleFiles = useCallback(async (files, taskId) => {
    const valid = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.name.toLowerCase().endsWith(".dcm")
    );
    if (!valid.length) {
      toast.error("Only image or DICOM files are accepted.");
      return;
    }

    setUploading(true);

    await apiFetch(`${BACKEND()}/api/tasks/${taskId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "in_progress" }),
    }).catch(() => null);

    for (const file of valid) {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("task", taskId);
      formData.append("project", projectId);

      try {
        const res = await apiFetch(`${BACKEND()}/api/submissions`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? "Upload failed");

        await apiFetch(`${BACKEND()}/api/tasks/${taskId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "submitted" }),
        }).catch(() => null);

        setTasks((prev) =>
          prev.map((t) => t._id === taskId ? { ...t, status: "submitted" } : t)
        );
        toast.success(`${file.name} submitted`);
      } catch (err) {
        toast.error(err.message || `Failed to submit ${file.name}`);
        await apiFetch(`${BACKEND()}/api/tasks/${taskId}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "assigned" }),
        }).catch(() => null);
        setTasks((prev) =>
          prev.map((t) => t._id === taskId ? { ...t, status: "assigned" } : t)
        );
      }
    }

    setUploading(false);
    setActiveTaskId(null);
  }, [projectId]);

  const handleDelete = async (taskId) => {
    try {
      const res = await apiFetch(`${BACKEND()}/api/tasks/${taskId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success("Task removed");
    } catch {
      toast.error("Could not remove task");
    }
  };

  const onDrop = (e, taskId) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files, taskId);
  };

  const canUpload = (status) => ["assigned", "rejected"].includes(status);

  const stats = [
    { label: "Total",        value: tasks.length,                                          color: "text-foreground" },
    { label: "Ready",        value: tasks.filter((t) => t.status === "assigned").length,   color: "text-amber-400" },
    { label: "Under Review", value: tasks.filter((t) => t.status === "submitted").length,  color: "text-violet-400" },
    { label: "Approved",     value: tasks.filter((t) => t.status === "approved").length,   color: "text-emerald-400" },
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

      {/* Task list */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">Assigned Collection Tasks</p>

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <ImageIcon className="size-10 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No collection tasks assigned yet</p>
          </div>
        ) : (
          tasks.map((task) => {
            const meta = STATUS_META[task.status] ?? STATUS_META.pending;
            const Icon = meta.icon;
            const isExpanded = activeTaskId === task._id;

            return (
              <div key={task._id} className="rounded-xl border border-white/10 bg-card overflow-hidden">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="size-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                    <File className="size-5 text-muted-foreground" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{task.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {task.data?.mediaType ?? "image"} ·{" "}
                      {new Date(task.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>

                  <span className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${meta.classes}`}>
                    <Icon className="size-3" />
                    {meta.label}
                  </span>

                  {canUpload(task.status) && (
                    <button
                      type="button"
                      onClick={() => setActiveTaskId(isExpanded ? null : task._id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors shrink-0"
                    >
                      {task.status === "rejected" ? (
                        <><RotateCcw className="size-3" /> Resubmit</>
                      ) : (
                        <><CloudUpload className="size-3" /> Upload</>
                      )}
                    </button>
                  )}

                  {task.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleDelete(task._id)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>

                {/* Inline upload zone */}
                {isExpanded && (
                  <div
                    onDragEnter={() => setDragging(true)}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => onDrop(e, task._id)}
                    onClick={() => fileInputRef.current?.click()}
                    className={`mx-4 mb-4 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer py-8 transition-colors ${
                      dragging ? "border-primary bg-primary/5" : "border-white/20 hover:border-primary/40"
                    }`}
                  >
                    <CloudUpload className="size-7 text-primary" />
                    <p className="text-sm text-muted-foreground">
                      {uploading ? "Uploading…" : "Drop file here or click to browse"}
                    </p>
                    <p className="text-xs text-muted-foreground/60">JPEG, PNG, WebP, DICOM</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,.dcm"
                      className="hidden"
                      onChange={(e) => handleFiles(e.target.files, task._id)}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
