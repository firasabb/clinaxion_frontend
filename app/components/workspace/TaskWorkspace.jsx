import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { MediaViewer } from "./MediaViewer";
import { AnnotationRenderer } from "./AnnotationRenderer";
import { AnnotationToolbar } from "./AnnotationToolbar";
import { SubmitPanel } from "./SubmitPanel";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");
const CANVAS_TYPES = ["bbox", "polygon", "landmark"];

// ─── Skeleton ────────────────────────────────────────────────────────────────
function WorkspaceSkeleton() {
  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden animate-pulse">
      <div className="h-14 border-b border-white/10 bg-card" />
      <div className="flex-1 grid grid-cols-[40%_40%_20%] gap-0 overflow-hidden">
        <div className="bg-zinc-950 m-3 rounded-xl" />
        <div className="bg-card m-3 rounded-xl border border-white/10" />
        <div className="bg-card m-3 rounded-xl border border-white/10" />
      </div>
    </div>
  );
}

// ─── Success state ────────────────────────────────────────────────────────────
function SuccessScreen({ onNext }) {
  return (
    <div className="h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-5 text-center max-w-xs">
        <CheckCircle2 className="size-16 text-emerald-400" />
        <h2 className="text-xl font-bold text-foreground">Submitted!</h2>
        <p className="text-sm text-muted-foreground">
          Your annotation is under review. Earnings are pending approval and will appear in your account within 48 hours.
        </p>
        <button
          type="button"
          onClick={onNext}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Next task
        </button>
      </div>
    </div>
  );
}

// ─── Main workspace ───────────────────────────────────────────────────────────
export function TaskWorkspace() {
  const { taskId } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  const [annotations, setAnnotations] = useState([]);
  const [selectedLabel, setSelectedLabel] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [confidence, setConfidence] = useState(3);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [instructionsOpen, setInstructionsOpen] = useState(true);

  const imageRef = useRef(null);

  // ── Fetch task ──
  useEffect(() => {
    setLoading(true);
    apiFetch(`${BACKEND()}/api/tasks/${taskId}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((data) => {
        const t = data?.task ?? data;
        setTask(t);
        const labels = t?.job?.labels ?? t?.data?.labels ?? [];
        if (labels.length) setSelectedLabel(labels[0]);
      })
      .catch(() => setTask(null))
      .finally(() => setLoading(false));
  }, [taskId]);

  // ── Unsaved guard ──
  useEffect(() => {
    const handler = (e) => {
      if (annotations.length > 0 && !submitted) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [annotations.length, submitted]);

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handler = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;

      if (e.key === "u" || e.key === "U") {
        handleUndo();
      } else if (e.key === "c" || e.key === "C") {
        handleClearAll();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          setAnnotations((prev) => prev.filter((a) => a.id !== selectedId));
          setSelectedId(null);
        }
      } else if (e.key >= "1" && e.key <= "9") {
        const idx = parseInt(e.key, 10) - 1;
        const labels = task?.job?.labels ?? task?.data?.labels ?? [];
        if (labels[idx]) setSelectedLabel(labels[idx]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedId, task, annotations]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUndo = useCallback(() => {
    setAnnotations((prev) => prev.slice(0, -1));
  }, []);

  const handleClearAll = useCallback(() => {
    setAnnotations([]);
  }, []);

  // ── Submit ──
  const handleSubmit = async () => {
    if (!task) return;
    setSubmitting(true);
    setSubmitError(null);

    const job = task.job ?? {};
    const jobId = job._id ?? job.id ?? task.jobId;
    const annotationType = job.annotationType ?? task.data?.annotationType;

    try {
      const res = await apiFetch(`${BACKEND()}/api/tasks/${taskId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          jobId,
          annotationType,
          annotations,
          confidence,
          notes,
          submittedAt: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Submission failed");
      }

      setSubmitted(true);
      toast.success("Submitted successfully!");
    } catch (err) {
      setSubmitError(err.message || "Failed to submit — please try again");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading / error states ──
  if (loading) return <WorkspaceSkeleton />;

  if (!task) {
    return (
      <div className="h-screen bg-background flex flex-col items-center justify-center gap-3">
        <p className="text-foreground font-medium">Task not found</p>
        <button type="button" onClick={() => navigate("/projects")} className="text-sm text-primary hover:underline">
          Back to projects
        </button>
      </div>
    );
  }

  if (submitted) {
    return <SuccessScreen onNext={() => navigate("/tasks/next")} />;
  }

  const job = task.job ?? {};
  const labels = job.labels ?? task.data?.labels ?? [];
  const annotationType = job.annotationType ?? task.data?.annotationType ?? "bbox";
  const mediaType = task.data?.mediaType ?? "image";
  const mediaUrl = task.data?.mediaUrl ?? "";
  const isCanvas = CANVAS_TYPES.includes(annotationType);
  const taskNum = task._id?.slice(-6).toUpperCase();

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* ── Header bar ── */}
      <header className="shrink-0 h-14 border-b border-white/10 bg-background/90 backdrop-blur-xl flex items-center px-4 gap-3 z-20">
        <button
          type="button"
          onClick={() => {
            if (annotations.length > 0 && !submitted) {
              if (!window.confirm("You have unsaved annotations. Leave anyway?")) return;
            }
            navigate(-1);
          }}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
        </button>
        <span className="text-sm font-semibold text-foreground truncate flex-1">{job.title ?? task.title}</span>
        <span className="text-xs text-muted-foreground font-mono shrink-0">#{taskNum}</span>
      </header>

      {/* ── Instructions collapsible ── */}
      {job.instructions && (
        <div className="shrink-0 border-b border-white/10 bg-card/50">
          <button
            type="button"
            onClick={() => setInstructionsOpen((o) => !o)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {instructionsOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            Instructions
          </button>
          {instructionsOpen && (
            <div className="px-4 pb-3 text-sm text-foreground/80 leading-relaxed max-h-32 overflow-y-auto">
              {job.instructions}
            </div>
          )}
        </div>
      )}

      {/* ── Three-zone layout ── */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">

        {/* Zone 1 — MediaViewer (40%) */}
        <div className="md:w-[40%] shrink-0 flex flex-col border-r border-white/10 overflow-hidden">
          <div className="flex-1 p-3 overflow-hidden">
            <MediaViewer
              mediaType={mediaType}
              mediaUrl={mediaUrl}
              textContent={task.data?.textContent}
              imageRef={imageRef}
            />
          </div>
        </div>

        {/* Zone 2 — AnnotationRenderer (40%) */}
        <div className="md:w-[40%] shrink-0 flex flex-col border-r border-white/10 overflow-hidden">
          {/* toolbar pinned at bottom of this column */}
          <div className="flex-1 overflow-hidden relative">
            <AnnotationRenderer
              annotationType={annotationType}
              annotations={annotations}
              setAnnotations={setAnnotations}
              selectedLabel={selectedLabel}
              labels={labels}
              imageRef={imageRef}
              selectedId={selectedId}
              setSelectedId={setSelectedId}
              multiSelect={job.multiSelect}
            />
          </div>
          {isCanvas && (
            <div className="shrink-0 border-t border-white/10 bg-card/60 px-3 py-2.5">
              <AnnotationToolbar
                annotationType={annotationType}
                labels={labels}
                selectedLabel={selectedLabel}
                setSelectedLabel={setSelectedLabel}
                annotations={annotations}
                onUndo={handleUndo}
                onClearAll={handleClearAll}
              />
            </div>
          )}
        </div>

        {/* Zone 3 — SubmitPanel (20%) */}
        <div className="md:w-[20%] shrink-0 flex flex-col overflow-y-auto p-4 bg-card/30">
          <SubmitPanel
            payRange={job.payRange}
            confidence={confidence}
            setConfidence={setConfidence}
            notes={notes}
            setNotes={setNotes}
            annotations={annotations}
            submitting={submitting}
            onSubmit={handleSubmit}
            error={submitError}
          />
        </div>
      </div>
    </div>
  );
}
