import { useNavigate } from "react-router-dom";
import { Calendar, CheckCircle2, XCircle, Users } from "lucide-react";

/** @type {Record<string, { label: string; classes: string }>} */
const ROLE_META = {
  admin:           { label: "Admin",           classes: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
  moderator:       { label: "Moderator",       classes: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  data_collector:  { label: "Collector",       classes: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  data_annotator:  { label: "Annotator",       classes: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
  qa:              { label: "QA",              classes: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
};

const STATUS_META = {
  active:    { label: "Active",    classes: "bg-emerald-500/15 text-emerald-400" },
  paused:    { label: "Paused",    classes: "bg-amber-500/15 text-amber-400" },
  completed: { label: "Completed", classes: "bg-zinc-500/15 text-zinc-400" },
};

/**
 * @param {{ project: import("./types").Project; onApply?: (project: import("./types").Project) => void }} props
 */
export function ProjectCard({ project, onApply }) {
  const navigate = useNavigate();
  const status = STATUS_META[project.status] ?? STATUS_META.active;
  const { total, completed } = project.taskStats ? project.taskStats : { total: 0, completed: 0 };
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <button
      type="button"
      onClick={() => navigate(`/projects/${project._id}`)}
      className="group w-full text-left rounded-2xl border border-white/10 bg-card hover:border-primary/30 hover:bg-card/80 transition-all duration-200 p-5 flex flex-col gap-4"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {project.name}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{project.description}</p>
        </div>
        <span className={`shrink-0 text-[11px] font-medium px-2 py-0.5 rounded-full ${status.classes}`}>
          {status.label}
        </span>
      </div>

      {/* Tags row */}
      <div className="flex flex-wrap gap-2">
        {project.userRole && (
          <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${ROLE_META[project.userRole]?.classes ?? "bg-white/10 text-zinc-400 border-white/10"}`}>
            {ROLE_META[project.userRole]?.label ?? project.userRole}
          </span>
        )}
        {project.specialty && (
          <span className="text-[11px] px-2.5 py-0.5 rounded-full border border-white/10 text-muted-foreground">
            {project.specialty}
          </span>
        )}
        {project.annotationType && (
          <span className="text-[11px] px-2.5 py-0.5 rounded-full border border-white/10 text-muted-foreground capitalize">
            {project.annotationType.replace("_", " ")}
          </span>
        )}
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] text-muted-foreground">
          <span>{completed} / {total} tasks</span>
          <span>{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
        {project.teamSize && (
          <span className="flex items-center gap-1">
            <Users className="size-3" /> {project.teamSize}
          </span>
        )}
        {project.isMember ? (
          <span className="flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="size-3" /> Joined
          </span>
        ) : (
          <span className="flex items-center gap-1 text-amber-400">
            <XCircle className="size-3" /> Not Joined
          </span>
        )}
        {project.deadline && (
          <span className="flex items-center gap-1 ml-auto">
            <Calendar className="size-3" />
            {new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
      </div>
    </button>
  );
}
