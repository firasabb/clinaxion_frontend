import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, XCircle, MessageSquare, ImageIcon, X, ChevronDown } from "lucide-react";
import { apiFetch } from "../../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:            { label: "Pending Review",     classes: "text-amber-400 bg-amber-500/10" },
  approved:           { label: "Approved",           classes: "text-emerald-400 bg-emerald-500/10" },
  rejected:           { label: "Rejected",           classes: "text-red-400 bg-red-500/10" },
  revision_requested: { label: "Revision Requested", classes: "text-violet-400 bg-violet-500/10" },
};

/** @param {{ project: object, tasks: object[], userSubmissions: object[] }} props */
export function QAView({ userSubmissions: initialSubmissions }) {
  const [submissions, setSubmissions] = useState(initialSubmissions);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [expandedId, setExpandedId] = useState(null);
  const [rejectNote, setRejectNote] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);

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
        status === "approved"           ? "Annotation approved" :
        status === "rejected"           ? "Annotation rejected" :
        "Revision requested"
      );
    } catch (err) {
      toast.error(err.message || "Failed to update review");
    }
    setExpandedId(null);
    setRejectNote("");
    setRejectOpen(false);
  };

  const visible = submissions.filter((s) =>
    filterStatus === "all" ? true : s.status === filterStatus
  );

  const stats = [
    { label: "Total",    value: submissions.length,                                               color: "text-foreground" },
    { label: "Pending",  value: submissions.filter((s) => s.status === "pending").length,         color: "text-amber-400" },
    { label: "Approved", value: submissions.filter((s) => s.status === "approved").length,        color: "text-emerald-400" },
    { label: "Rejected", value: submissions.filter((s) => s.status === "rejected").length,        color: "text-red-400" },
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
        {["all", "pending", "approved", "rejected", "revision_requested"].map((s) => (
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

      {/* Submission list */}
      {submissions.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <CheckCircle2 className="size-10 text-emerald-400/40 mb-2" />
          <p className="text-sm text-muted-foreground">No submissions to review.</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <CheckCircle2 className="size-10 text-emerald-400/40 mb-2" />
          <p className="text-sm text-muted-foreground">Queue is empty for this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((sub) => {
            const meta = STATUS_META[sub.status] ?? STATUS_META.pending;
            const isExpanded = expandedId === sub._id;
            const isPending = sub.status === "pending";
            const annotations = Array.isArray(sub.data?.annotations) ? sub.data.annotations : [];
            const imageUrl = sub.task?.data?.mediaUrl ?? null;

            return (
              <div key={sub._id} className="rounded-xl border border-white/10 bg-card overflow-hidden">
                <div className="flex items-center gap-4 px-4 py-3">
                  <div className="size-14 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                    {imageUrl
                      ? <img src={imageUrl} alt="" className="size-full object-cover rounded-lg" />
                      : <ImageIcon className="size-6 text-muted-foreground" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-medium text-foreground truncate">
                        {sub.task?.title ?? `Task ${sub.task?._id ?? ""}`}
                      </p>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${meta.classes}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {sub.submittedBy?.name ?? "Unknown"} ·{" "}
                      {annotations.length} annotation{annotations.length !== 1 ? "s" : ""} ·{" "}
                      {sub.data?.confidence != null ? `Confidence ${sub.data.confidence}/5 · ` : ""}
                      v{sub.version}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(sub.createdAt).toLocaleDateString("en-US", {
                        month: "short", day: "numeric", year: "numeric",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {isPending && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedId(isExpanded ? null : sub._id);
                        setRejectOpen(false);
                        setRejectNote("");
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors shrink-0"
                    >
                      Review
                      <ChevronDown className={`size-3 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>

                {isExpanded && isPending && (
                  <div className="border-t border-white/10 px-4 py-4 bg-black/20 space-y-4">
                    <div className="rounded-xl bg-zinc-950 flex items-center justify-center h-48">
                      {imageUrl ? (
                        <img src={imageUrl} alt="task" className="max-h-full object-contain rounded-xl" />
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-muted-foreground/30">
                          <ImageIcon className="size-12" />
                          <p className="text-xs">Image preview not available</p>
                        </div>
                      )}
                    </div>

                    {rejectOpen && (
                      <div>
                        <label className="text-xs text-muted-foreground mb-1.5 block">
                          Reason for rejection (required)
                        </label>
                        <textarea
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          rows={2}
                          placeholder="Describe the issue…"
                          className="w-full rounded-lg border border-white/10 bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50"
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReview(sub._id, "approved")}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500/15 text-emerald-400 text-sm font-medium hover:bg-emerald-500/25 transition-colors"
                      >
                        <CheckCircle2 className="size-4" /> Approve
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!rejectOpen) { setRejectOpen(true); return; }
                          if (!rejectNote.trim()) { toast.error("Please provide a reason."); return; }
                          handleReview(sub._id, "rejected", rejectNote);
                        }}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-500/15 text-red-400 text-sm font-medium hover:bg-red-500/25 transition-colors"
                      >
                        <XCircle className="size-4" /> {rejectOpen ? "Confirm Reject" : "Reject"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReview(sub._id, "revision_requested")}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/5 text-muted-foreground text-sm font-medium hover:bg-white/10 transition-colors"
                      >
                        <MessageSquare className="size-4" /> Request Revision
                      </button>

                      {rejectOpen && (
                        <button
                          type="button"
                          onClick={() => { setRejectOpen(false); setRejectNote(""); }}
                          className="ml-auto p-2 rounded-lg hover:bg-white/5 text-muted-foreground"
                        >
                          <X className="size-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
