import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FolderKanban } from "lucide-react";
import { CollectorView }  from "./roles/CollectorView";
import { AnnotatorView }  from "./roles/AnnotatorView";
import { QAView }         from "./roles/QAView";
import { AdminView }      from "./roles/AdminView";
import { ModeratorView }  from "./roles/ModeratorView";
import { apiFetch } from "../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const ROLE_META = {
  admin:          { label: "Admin",      classes: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
  moderator:      { label: "Moderator",  classes: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  data_collector: { label: "Collector",  classes: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  data_annotator: { label: "Annotator",  classes: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
  qa:             { label: "QA",         classes: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
};

const STATUS_META = {
  active:    { label: "Active",    classes: "text-emerald-400 bg-emerald-500/10" },
  paused:    { label: "Paused",    classes: "text-amber-400 bg-amber-500/10" },
  completed: { label: "Completed", classes: "text-zinc-400 bg-zinc-500/10" },
};

function RoleView({ project, tasks, userSubmissions }) {
  const props = { project, tasks, userSubmissions };
  switch (project.userRole) {
    case "admin":          return <AdminView {...props} />;
    case "moderator":      return <ModeratorView {...props} />;
    case "data_collector": return <CollectorView {...props} />;
    case "data_annotator": return <AnnotatorView {...props} />;
    case "qa":             return <QAView {...props} />;
    default:
      return (
        <div className="flex flex-col items-center py-24 text-center">
          <p className="text-muted-foreground text-sm">
            Unrecognised role: <strong>{project.userRole}</strong>
          </p>
        </div>
      );
  }
}

export function TaskPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [userSubmissions, setUserSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/projects/${projectId}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const p = data?.project ?? data;
        setProject(p);
        setTasks(Array.isArray(p?.tasks) ? p.tasks : []);
        setUserSubmissions(Array.isArray(p?.userSubmissions) ? p.userSubmissions : []);
      })
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  }, [projectId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm animate-pulse">Loading project…</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <FolderKanban className="size-12 text-muted-foreground/30" />
        <p className="text-foreground font-medium">Project not found</p>
        <button type="button" onClick={() => navigate("/projects")} className="text-sm text-primary hover:underline">
          Back to projects
        </button>
      </div>
    );
  }

  const roleMeta   = ROLE_META[project.userRole] ?? { label: project.userRole ?? "Unknown", classes: "bg-white/10 text-zinc-400 border-white/10" };
  const statusMeta = STATUS_META[project.status] ?? STATUS_META.active;
  const total      = project.taskStats?.total ?? tasks.length;
  const completed  = project.taskStats?.completed ?? 0;
  const pct        = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-background/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/projects")}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
            Projects
          </button>
          <span className="text-white/20">/</span>
          <span className="text-sm text-foreground font-medium truncate">{project.name ?? project.title}</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Project header card */}
        <div className="rounded-2xl border border-white/10 bg-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <FolderKanban className="size-6 text-primary" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-foreground">{project.name ?? project.title}</h1>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${statusMeta.classes}`}>
                  {statusMeta.label}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-3">{project.description}</p>

              <div className="flex flex-wrap gap-2 mb-4">
                <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${roleMeta.classes}`}>
                  Your role: {roleMeta.label}
                </span>
                {project.specialty && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full border border-white/10 text-muted-foreground">
                    {project.specialty}
                  </span>
                )}
                {project.annotationType && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full border border-white/10 text-muted-foreground capitalize">
                    {project.annotationType.replace("_", " ")}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{completed} / {total} tasks completed</span>
                  <span>{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Role-specific work area */}
        <RoleView project={project} tasks={tasks} userSubmissions={userSubmissions} />
      </main>
    </div>
  );
}
