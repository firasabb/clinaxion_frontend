import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, XCircle, MessageSquare, ImageIcon,
  User, Calendar, Hash, Layers,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:            { label: "Pending Review",     classes: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  approved:           { label: "Approved",           classes: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  rejected:           { label: "Rejected",           classes: "text-red-400 bg-red-500/10 border-red-500/20" },
  revision_requested: { label: "Needs Revision",     classes: "text-violet-400 bg-violet-500/10 border-violet-500/20" },
};

function Detail({ icon: Icon, label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="size-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div>
        <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="text-sm text-foreground mt-0.5">{value}</p>
      </div>
    </div>
  );
}

/** @param {{ onLogout: () => void }} props */
export function ManageSubmission({ onLogout }) {
  const navigate = useNavigate();
  const { submissionId } = useParams();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewNotes, setReviewNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/admin/submissions/${submissionId}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setSubmission(d?.submission ?? d))
      .catch(() => toast.error("Failed to load submission"))
      .finally(() => setLoading(false));
  }, [submissionId]);

  const handleReview = async (status) => {
    if (status === "rejected" && !reviewNotes.trim()) {
      toast.error("Please provide a reason for rejection.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/admin/submissions/${submissionId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNotes: reviewNotes.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Review failed");
      }
      setSubmission((prev) => ({ ...prev, status, reviewNotes: reviewNotes.trim() }));
      toast.success(
        status === "approved"           ? "Submission approved" :
        status === "rejected"           ? "Submission rejected" :
        "Revision requested"
      );
    } catch (err) {
      toast.error(err.message || "Failed to update review");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-card border border-white/10 animate-pulse" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (!submission) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="flex flex-col items-center py-24 text-center">
          <p className="text-foreground font-medium">Submission not found</p>
          <button type="button" onClick={() => navigate("/admin/submissions")} className="mt-3 text-sm text-primary hover:underline">
            Back to Submissions
          </button>
        </div>
      </AdminLayout>
    );
  }

  const meta = STATUS_META[submission.status] ?? STATUS_META.pending;
  const isPending = submission.status === "pending";
  const annotations = Array.isArray(submission.data?.annotations) ? submission.data.annotations : [];
  const imageUrl = submission.task?.data?.mediaUrl ?? null;

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Submissions", `Submission ${submissionId.slice(-6)}`]} />

      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate("/admin/submissions")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" /> Submissions
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left — image preview + details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Status badge */}
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium px-3 py-1.5 rounded-full border ${meta.classes}`}>
              {meta.label}
            </span>
            <span className="text-xs text-muted-foreground">v{submission.version ?? 1}</span>
          </div>

          {/* Task title */}
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {submission.task?.title ?? `Task ${submission.task?._id ?? ""}`}
            </h1>
            <p className="text-sm text-muted-foreground mt-1 capitalize">
              {submission.task?.data?.annotationType?.replace("_", " ") ?? "annotation"}
            </p>
          </div>

          {/* Image preview */}
          <div className="rounded-2xl bg-zinc-950 border border-white/10 flex items-center justify-center min-h-64 overflow-hidden">
            {imageUrl ? (
              <img src={imageUrl} alt="task media" className="max-h-96 object-contain" />
            ) : (
              <div className="flex flex-col items-center gap-3 text-muted-foreground/30 py-16">
                <ImageIcon className="size-16" />
                <p className="text-sm">No image preview available</p>
              </div>
            )}
          </div>

          {/* Annotation data */}
          {annotations.length > 0 && (
            <div className="rounded-xl border border-white/10 bg-card p-5">
              <p className="text-sm font-semibold text-foreground mb-3">
                Annotations ({annotations.length})
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {annotations.map((ann, i) => (
                  <div key={i} className="text-xs text-muted-foreground font-mono bg-white/5 rounded-lg px-3 py-2">
                    {JSON.stringify(ann)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Prior review notes */}
          {submission.reviewNotes && (
            <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-5 py-4">
              <p className="text-xs font-medium text-violet-400 mb-1">Review Notes</p>
              <p className="text-sm text-muted-foreground">{submission.reviewNotes}</p>
            </div>
          )}
        </div>

        {/* Right — meta + actions */}
        <div className="space-y-4">
          {/* Submission details */}
          <div className="rounded-xl border border-white/10 bg-card p-5 space-y-4">
            <p className="text-sm font-semibold text-foreground">Details</p>
            <Detail icon={User}     label="Submitted By" value={submission.submittedBy?.name ?? submission.submittedBy?.email} />
            <Detail icon={Calendar} label="Submitted At"  value={submission.createdAt ? new Date(submission.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null} />
            <Detail icon={Hash}     label="Version"       value={`v${submission.version ?? 1}`} />
            <Detail icon={Layers}   label="Annotations"   value={`${annotations.length} annotation${annotations.length !== 1 ? "s" : ""}`} />
            {submission.data?.confidence != null && (
              <Detail icon={CheckCircle2} label="Confidence" value={`${submission.data.confidence} / 5`} />
            )}
          </div>

          {/* Review actions */}
          {isPending && (
            <div className="rounded-xl border border-white/10 bg-card p-5 space-y-4">
              <p className="text-sm font-semibold text-foreground">Review</p>

              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">Notes (required for rejection)</label>
                <textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  rows={3}
                  placeholder="Describe your decision…"
                  className="w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50"
                />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleReview("approved")}
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-sm font-medium hover:bg-emerald-500/25 transition-colors disabled:opacity-50"
                >
                  <CheckCircle2 className="size-4" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleReview("rejected")}
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-500/15 text-red-400 text-sm font-medium hover:bg-red-500/25 transition-colors disabled:opacity-50"
                >
                  <XCircle className="size-4" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleReview("revision_requested")}
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/5 text-muted-foreground text-sm font-medium hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  <MessageSquare className="size-4" /> Request Revision
                </button>
              </div>
            </div>
          )}

          {!isPending && (
            <div className={`rounded-xl border p-4 text-center ${meta.classes}`}>
              <p className="text-sm font-medium">{meta.label}</p>
              {submission.reviewNotes && (
                <p className="text-xs text-muted-foreground mt-1">{submission.reviewNotes}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
