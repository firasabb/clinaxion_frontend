import { useState } from "react";
import { Users, BarChart3, CheckCircle2, Clock, Download } from "lucide-react";
import { apiFetch } from "../../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

/** @param {{ project: object, tasks: object[], userSubmissions: object[] }} props */
export function AdminView({ project, tasks, userSubmissions: submissions }) {
  const projectId = project._id ?? project.id;

  const taskStats = project.taskStats ?? {
    total:      tasks.length,
    completed:  tasks.filter((t) => t.status === "approved").length,
    inProgress: tasks.filter((t) => ["in_progress", "submitted"].includes(t.status)).length,
    pending:    tasks.filter((t) => ["pending", "assigned"].includes(t.status)).length,
  };

  const pct = taskStats.total > 0 ? Math.round((taskStats.completed / taskStats.total) * 100) : 0;

  const subApproved  = submissions.filter((s) => s.status === "approved").length;
  const subRejected  = submissions.filter((s) => s.status === "rejected").length;
  const subPending   = submissions.filter((s) => s.status === "pending").length;
  const approvalRate = submissions.length > 0
    ? Math.round((subApproved / submissions.length) * 100)
    : 0;

  const recentActivity = [...submissions]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Overall progress */}
      <div className="rounded-xl border border-white/10 bg-card p-5 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="size-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">Overall Progress</p>
          <span className="ml-auto text-sm font-bold text-primary">{pct}%</span>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="grid grid-cols-4 gap-2 mt-2">
          {[
            { label: "Total",       value: taskStats.total,       color: "text-foreground" },
            { label: "Completed",   value: taskStats.completed,   color: "text-emerald-400" },
            { label: "In Progress", value: taskStats.inProgress,  color: "text-amber-400" },
            { label: "Pending",     value: taskStats.pending,     color: "text-muted-foreground" },
          ].map(({ label, value, color }) => (
            <div key={label} className="text-center">
              <p className={`text-lg font-bold ${color}`}>{value}</p>
              <p className="text-[11px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Submission review stats */}
      <div className="rounded-xl border border-white/10 bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex items-center gap-2">
          <CheckCircle2 className="size-4 text-emerald-400" />
          <p className="text-sm font-semibold text-foreground">Submission Review</p>
        </div>
        <div className="grid grid-cols-4 divide-x divide-white/10">
          {[
            { label: "Total",    value: submissions.length, color: "text-foreground" },
            { label: "Pending",  value: subPending,         color: "text-amber-400" },
            { label: "Approved", value: subApproved,        color: "text-emerald-400" },
            { label: "Rejected", value: subRejected,        color: "text-red-400" },
          ].map(({ label, value, color }) => (
            <div key={label} className="p-4 text-center">
              <p className={`text-xl font-bold ${color}`}>{value}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>
        {submissions.length > 0 && (
          <div className="px-5 pb-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
              <span>Approval rate</span>
              <span className="text-emerald-400 font-medium">{approvalRate}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${approvalRate}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Team overview */}
      <div className="rounded-xl border border-white/10 bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <p className="text-sm font-semibold text-foreground">Team Overview</p>
        </div>
        <div className="px-5 py-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] text-muted-foreground mb-0.5">Team Size</p>
            <p className="text-lg font-bold text-foreground">{project.teamSize ?? "—"}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-0.5">Deadline</p>
            <p className="text-sm font-medium text-foreground">
              {project.deadline
                ? new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : "No deadline"}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-0.5">Specialty</p>
            <p className="text-sm font-medium text-foreground">{project.specialty ?? "—"}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground mb-0.5">Annotation Type</p>
            <p className="text-sm font-medium text-foreground capitalize">
              {project.annotationType?.replace("_", " ") ?? "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Recent submissions activity */}
      {recentActivity.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-card overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center gap-2">
            <Clock className="size-4 text-primary" />
            <p className="text-sm font-semibold text-foreground">Recent Submissions</p>
          </div>
          <div className="divide-y divide-white/10">
            {recentActivity.map((sub) => (
              <div key={sub._id} className="px-5 py-3 flex items-center gap-3 text-sm">
                <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                  {(sub.submittedBy?.name ?? "?").charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-foreground truncate">{sub.submittedBy?.name ?? "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">
                    {sub.task?.title ?? `Task ${sub.task?._id ?? ""}`} · {sub.status}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {new Date(sub.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Export */}
      <button
        type="button"
        onClick={() => window.open(`${BACKEND()}/api/projects/${projectId}/export`, "_blank")}
        className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/10 bg-card text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
      >
        <Download className="size-4" />
        Export Dataset
      </button>
    </div>
  );
}
