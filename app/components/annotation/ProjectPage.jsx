import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, FolderKanban, ImageIcon, ChevronRight, RotateCcw, Clock, Upload, AlertCircle } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AssetUpload } from "../workspace/AssetUpload";
import { ConsentFormModal } from "../workspace/ConsentFormModal";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");


const SUBMISSION_STATUS_META = {
  pending:            { label: "Under Review",      classes: "text-amber-400 bg-amber-500/10" },
  approved:           { label: "Approved",          classes: "text-emerald-400 bg-emerald-500/10" },
  rejected:           { label: "Rejected",          classes: "text-red-400 bg-red-500/10" },
  revision_requested: { label: "Needs Revision",    classes: "text-violet-400 bg-violet-500/10" },
};

const PROJECT_STATUS_META = {
  active:    { label: "Active",    classes: "text-emerald-400 bg-emerald-500/10" },
  paused:    { label: "Paused",    classes: "text-amber-400 bg-amber-500/10" },
  completed: { label: "Completed", classes: "text-zinc-400 bg-zinc-500/10" },
};

export function ProjectPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [userSubmissions, setUserSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("tasks");
  const [uploadTask, setUploadTask] = useState(null); // { taskId, jobId }
  const [consentPrereq, setConsentPrereq] = useState(null); // prerequisite object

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

  const statusMeta = PROJECT_STATUS_META[project.status] ?? PROJECT_STATUS_META.active;
  const total     = project.taskStats?.total ?? tasks.length;
  const completed = project.taskStats?.completed ?? tasks.filter((t) => t.status === "approved").length;
  const pct       = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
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

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Project header card */}
        <div className="rounded-2xl border border-white/10 bg-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="size-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <FolderKanban className="size-6 text-primary" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-foreground">{project.name ?? project.title}</h1>
                {project.isMember && (
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full text-emerald-400 bg-emerald-500/10`}>
                    Active
                  </span>
                )}
                {!project.isMember && (
                  <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full text-zinc-500 bg-zinc-500/10`}>
                    Inactive
                  </span>
                )}
              </div>

              {project.description && (
                <p className="text-sm text-muted-foreground mb-3">{project.description}</p>
              )}

              <div className="flex flex-wrap gap-2 mb-4">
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
                {project.deadline && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full border border-white/10 text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    {new Date(project.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                )}
              </div>

              {/* Progress */}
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

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-card border border-white/10 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("tasks")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "tasks" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Tasks
            {tasks.length > 0 && (
              <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded-full bg-white/10">
                {tasks.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("submissions")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "submissions" ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            My Submissions
            {userSubmissions.length > 0 && (
              <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded-full bg-white/10">
                {userSubmissions.length}
              </span>
            )}
          </button>
        </div>

        {/* Tasks tab */}
        {activeTab === "tasks" && (
          <div className="space-y-2">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <FolderKanban className="size-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No tasks assigned yet.</p>
              </div>
            ) : (
              tasks.map((task) => {
                const isMember    = project.isMember ?? false;
                const isAssigned  = isMember && (task.isAssigned ?? false);
                const prereqList  = Object.values(task.prerequisites ?? {});
                const pendingPrereqs = prereqList.filter((p) => p.completed === false);
                const hasBlockingPrereqs = pendingPrereqs.length > 0;
                const canWork     = isAssigned && !hasBlockingPrereqs && ["assigned", "in_progress", "rejected", "open"].includes(task.status);
                const roles       = Array.isArray(project.memberRoles) ? project.memberRoles : [];
                const canUpload   = isMember && roles.some((r) => ["collector", "coordinator"].includes(r));
                const jobId       = typeof task.job === "object" ? (task.job?._id ?? task.job?.id) : (task.job ?? task.jobId);
                return (
                  <div
                    key={task._id}
                    className={`rounded-xl border bg-card overflow-hidden transition-colors ${
                      canWork
                        ? "border-white/10 hover:border-primary/30"
                        : "border-white/5 opacity-60"
                    }`}
                  >
                    <div
                      onClick={() => canWork && navigate(`/tasks/${task._id}`)}
                      className={`flex items-center gap-4 px-4 py-3 ${canWork ? "cursor-pointer" : ""}`}
                    >
                      {/* Thumbnail */}
                      <div className="size-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                        {task.data?.mediaUrl ? (
                          <img src={task.data.mediaUrl} alt="" className="size-full object-cover rounded-lg" />
                        ) : (
                          <ImageIcon className="size-5 text-muted-foreground" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{task.title}</p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {task.data?.annotationType?.replace("_", " ") ?? task.type ?? "task"}
                          {task.updatedAt && ` · ${new Date(task.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                        </p>
                      </div>

                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${
                        isAssigned
                          ? "text-emerald-400 bg-emerald-500/10"
                          : "text-zinc-500 bg-zinc-500/10"
                      }`}>
                        {isAssigned ? "Active" : "Inactive"}
                      </span>

                      {canUpload && (
                        <button
                          type="button"
                          disabled={hasBlockingPrereqs}
                          onClick={(e) => { e.stopPropagation(); setUploadTask({ taskId: task._id, jobId }); }}
                          className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                        >
                          <Upload className="size-3.5" />
                          Upload
                        </button>
                      )}
                      {task.status === "rejected" && isAssigned && <RotateCcw className="size-4 text-red-400 shrink-0" />}
                      {canWork && task.status !== "rejected" && <ChevronRight className="size-4 text-muted-foreground shrink-0" />}
                    </div>

                    {/* Pending prerequisites */}
                    {hasBlockingPrereqs && (
                      <div className="border-t border-white/10 px-4 py-3 bg-amber-500/5">
                        <p className="text-xs font-medium text-amber-400 mb-2 flex items-center gap-1.5">
                          <AlertCircle className="size-3.5 shrink-0" />
                          Please complete the following before getting started
                        </p>
                        <ul className="space-y-1">
                          {pendingPrereqs.map((pr) => {
                            const isConsent = pr.type === "consent_form";
                            return (
                              <li key={pr._id} className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span className="size-1.5 rounded-full bg-amber-400/60 shrink-0" />
                                {isConsent ? (
                                  <button
                                    type="button"
                                    onClick={() => setConsentPrereq(pr)}
                                    className="text-amber-400 hover:text-amber-300 hover:underline transition-colors text-left"
                                  >
                                    {pr.title}
                                  </button>
                                ) : (
                                  <span>{pr.title}</span>
                                )}
                                {pr.description && (
                                  <span className="text-white/30 truncate">— {pr.description}</span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Submissions tab */}
        {activeTab === "submissions" && (
          <div className="space-y-2">
            {userSubmissions.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <Clock className="size-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No submissions yet.</p>
              </div>
            ) : (
              userSubmissions.map((sub) => {
                const meta = SUBMISSION_STATUS_META[sub.status] ?? SUBMISSION_STATUS_META.pending;
                const annotations = Array.isArray(sub.data?.annotations) ? sub.data.annotations : [];
                const imageUrl = sub.task?.data?.mediaUrl ?? null;
                return (
                  <div key={sub._id} className="flex items-center gap-4 rounded-xl border border-white/10 bg-card px-4 py-3">
                    {/* Thumbnail */}
                    <div className="size-12 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                      {imageUrl ? (
                        <img src={imageUrl} alt="" className="size-full object-cover rounded-lg" />
                      ) : (
                        <ImageIcon className="size-5 text-muted-foreground" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {sub.task?.title ?? `Task ${sub.task?._id ?? ""}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {annotations.length} annotation{annotations.length !== 1 ? "s" : ""}
                        {sub.data?.confidence != null && ` · Confidence ${sub.data.confidence}/5`}
                        {" · "}v{sub.version ?? 1}
                        {sub.createdAt && ` · ${new Date(sub.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`}
                      </p>
                    </div>

                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${meta.classes}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>

      {uploadTask && (
        <AssetUpload
          taskId={uploadTask.taskId}
          jobId={uploadTask.jobId}
          onClose={() => setUploadTask(null)}
        />
      )}

      {consentPrereq && (
        <ConsentFormModal
          prerequisite={consentPrereq}
          onClose={() => setConsentPrereq(null)}
          onCompleted={() => {
            // Re-fetch project to update completed state
            apiFetch(`${BACKEND()}/api/projects/${projectId}`)
              .then((r) => r.ok ? r.json() : Promise.reject())
              .then((data) => {
                const p = data?.project ?? data;
                setProject(p);
                setTasks(Array.isArray(p?.tasks) ? p.tasks : []);
                setUserSubmissions(Array.isArray(p?.userSubmissions) ? p.userSubmissions : []);
              })
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
}
