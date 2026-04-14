import { useState } from "react";
import { ShieldCheck, AlertTriangle, Eye, CheckCircle2, XCircle, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "../../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:            { label: "Pending Review",     classes: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  approved:           { label: "Approved",           classes: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  rejected:           { label: "Rejected",           classes: "text-red-400 bg-red-500/10 border-red-500/20" },
  revision_requested: { label: "Revision Requested", classes: "text-violet-400 bg-violet-500/10 border-violet-500/20" },
};

/** @param {{ project: object, tasks: object[], userSubmissions: object[] }} props */
export function ModeratorView({ userSubmissions: initialSubmissions }) {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [showAll, setShowAll] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const handleReview = async (submissionId, status, reviewNotes = "") => {
    try {
      const res = await apiFetch(`${BACKEND()}/api/submissions/${submissionId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNotes }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Review failed");
      }
      setSubmissions((prev) => prev.map((s) => s._id === submissionId ? { ...s, status } : s));
      toast.success(
        status === "approved"           ? "Submission approved" :
        status === "rejected"           ? "Submission rejected" :
        "Revision requested"
      );
    } catch (err) {
      toast.error(err.message || "Failed to update review");
    }
    setExpandedId(null);
  };

  const total    = submissions.length;
  const approved = submissions.filter((s) => s.status === "approved").length;
  const rejected = submissions.filter((s) => s.status === "rejected").length;
  const pending  = submissions.filter((s) => s.status === "pending").length;
  const approvalRate  = total > 0 ? Math.round((approved / total) * 100) : 0;
  const rejectionRate = total > 0 ? Math.round((rejected / total) * 100) : 0;

  const confidenceScores = submissions
    .map((s) => s.data?.confidence)
    .filter((c) => typeof c === "number");
  const avgConfidence = confidenceScores.length > 0
    ? (confidenceScores.reduce((a, b) => a + b, 0) / confidenceScores.length).toFixed(1)
    : "—";

  const lowConfidence = submissions.filter(
    (s) => typeof s.data?.confidence === "number" && s.data.confidence < 3 && s.status === "pending"
  );

  const visibleSubmissions = showAll
    ? submissions.filter((s) => s.status === "pending")
    : lowConfidence;

  return (
    <div className="space-y-6">
      {/* Quality metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Avg. Confidence", value: `${avgConfidence}/5`, color: "text-primary" },
          { label: "Approval Rate",   value: `${approvalRate}%`,   color: "text-emerald-400" },
          { label: "Rejection Rate",  value: `${rejectionRate}%`,  color: "text-red-400" },
          { label: "Pending",         value: pending,              color: "text-amber-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-card p-4 text-center">
            <p className={`text-xl font-bold ${color}`}>{value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Submissions to review */}
      <div className="rounded-xl border border-white/10 bg-card overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex items-center gap-2">
          <AlertTriangle className="size-4 text-amber-400" />
          <p className="text-sm font-semibold text-foreground">
            {showAll ? "Pending Submissions" : "Low-Confidence Submissions"}
          </p>
          <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">
            {visibleSubmissions.length} {showAll ? "pending" : "flagged"}
          </span>
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="ml-auto text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <Eye className="size-3" />
            {showAll ? "Show low-confidence only" : "Show all pending"}
          </button>
        </div>

        {visibleSubmissions.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <ShieldCheck className="size-10 text-emerald-400/40 mb-2" />
            <p className="text-sm text-muted-foreground">
              {showAll ? "No pending submissions." : "No low-confidence submissions — quality looks good!"}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {visibleSubmissions.map((sub) => {
              const isExpanded = expandedId === sub._id;
              const confidence = sub.data?.confidence;
              return (
                <div key={sub._id} className="px-5 py-4 space-y-3">
                  <div className="flex items-start gap-4">
                    <AlertTriangle className={`size-4 mt-0.5 shrink-0 ${
                      typeof confidence === "number" && confidence < 2 ? "text-red-400" :
                      typeof confidence === "number" && confidence < 3 ? "text-amber-400" :
                      "text-blue-400"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-foreground truncate">
                          {sub.task?.title ?? `Task ${sub.task?._id ?? ""}`}
                        </p>
                        {confidence != null && (
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                            confidence < 2 ? "text-red-400 bg-red-500/10 border-red-500/20" :
                            confidence < 3 ? "text-amber-400 bg-amber-500/10 border-amber-500/20" :
                            "text-blue-400 bg-blue-500/10 border-blue-500/20"
                          }`}>
                            Confidence {confidence}/5
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {sub.submittedBy?.name ?? "Unknown"} · v{sub.version} ·{" "}
                        {new Date(sub.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : sub._id)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors shrink-0"
                    >
                      Review
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="flex items-center gap-2 pl-8">
                      <button
                        type="button"
                        onClick={() => handleReview(sub._id, "approved")}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-xs font-medium hover:bg-emerald-500/25 transition-colors"
                      >
                        <CheckCircle2 className="size-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(sub._id, "rejected")}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 text-red-400 text-xs font-medium hover:bg-red-500/25 transition-colors"
                      >
                        <XCircle className="size-3" /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReview(sub._id, "revision_requested")}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 text-muted-foreground text-xs font-medium hover:bg-white/10 transition-colors"
                      >
                        <MessageSquare className="size-3" /> Request Revision
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quality guidance */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
        <p className="text-sm font-medium text-amber-400 mb-1">Quality Notes</p>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Flag annotations with confidence &lt; 3 for re-review. Ensure all bounding boxes have at least 5px margin around lesion boundaries per project guidelines.
        </p>
      </div>
    </div>
  );
}
