import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft, ZoomIn, ZoomOut, RotateCcw, CheckCircle2, XCircle,
  FileText, ExternalLink, Loader2, User, Briefcase, Calendar, HardDrive,
} from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";
import { AdminLayout, PageHeader, Breadcrumb } from "./AdminLayout";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const STATUS_META = {
  pending:  { label: "Pending Review", classes: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  approved: { label: "Approved",       classes: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" },
  rejected: { label: "Rejected",       classes: "text-red-400 bg-red-500/10 border-red-500/20" },
};

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-white/5 last:border-0">
      <p className="text-xs text-muted-foreground w-28 shrink-0 pt-0.5">{label}</p>
      <div className="flex-1 min-w-0 text-sm text-foreground">{children}</div>
    </div>
  );
}

/** @param {{ onLogout: () => void }} props */
export function AssetReview({ onLogout }) {
  const navigate        = useNavigate();
  const { assetId }     = useParams();
  const location        = useLocation();
  const queueIds        = location.state?.ids ?? [];

  const [asset, setAsset]     = useState(null);
  const [loading, setLoading] = useState(true);

  // Image zoom
  const [zoom, setZoom]   = useState(1);
  const imgRef            = useRef(null);

  // Review form
  const [payout, setPayout]       = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting]     = useState(null); // "approve" | "reject"

  useEffect(() => {
    apiFetch(`${BACKEND()}/api/assets/${assetId}/review-detail`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => setAsset(d?.asset ?? d))
      .catch(() => { toast.error("Failed to load asset"); navigate(-1); })
      .finally(() => setLoading(false));
  }, [assetId, navigate]);

  const submitReview = async (decision) => {
    if (decision === "approved" && !payout && payout !== 0) { toast.error("Enter a payout amount"); return; }
    if (decision === "rejected" && !rejectReason.trim()) { toast.error("Enter a rejection reason"); return; }
    setSubmitting(decision === "approved" ? "approve" : "reject");
    try {
      const body = { decision };
      if (decision === "approved") body.awardedAmount = Number(payout);
      if (decision === "rejected") body.rejectionReason = rejectReason.trim();
      const res = await apiFetch(`${BACKEND()}/api/assets/${assetId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? `Failed to ${decision === "approved" ? "approve" : "reject"}`);
      }
      toast.success(decision === "approved" ? "Asset approved" : "Asset rejected");
      const currentIndex = queueIds.indexOf(assetId);
      const nextId = queueIds[currentIndex + 1];
      if (nextId) {
        navigate(`/admin/assets/${nextId}`, { state: { ids: queueIds } });
      } else {
        navigate("/admin/assets");
      }
    } catch (err) {
      toast.error(err.message || `Failed to ${decision === "approved" ? "approve" : "reject"}`);
    } finally {
      setSubmitting(null);
    }
  };

  const handleApprove = () => submitReview("approved");
  const handleReject  = () => submitReview("rejected");

  if (loading) {
    return (
      <AdminLayout onLogout={onLogout}>
        <div className="space-y-3 max-w-4xl animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 rounded-xl bg-card border border-white/10" />)}
        </div>
      </AdminLayout>
    );
  }

  if (!asset) return null;

  const fileName      = asset.originalName ?? asset.fileName ?? asset.file?.name ?? "Unnamed file";
  const fileUrl       = asset.url ?? asset.fileUrl ?? asset.file?.url;
  const isImage       = asset.mimeType?.startsWith("image/") ?? fileUrl?.match(/\.(jpe?g|png|webp|gif|bmp)$/i);
  const statusMeta    = STATUS_META[asset.status] ?? STATUS_META.pending;
  const consentDone   = asset.hasConsent ?? asset.consent?.confirmed ?? false;
  const consentPdfUrl = asset.consent?.pdfUrl ?? asset.consentPdfUrl ?? null;
  const coordinator   = asset.uploadedBy ?? asset.coordinator ?? asset.userId;
  const coordinatorName = typeof coordinator === "object"
    ? (coordinator?.name ?? coordinator?.username ?? coordinator?.email ?? "Unknown")
    : (coordinator ?? "—");
  const job           = asset.jobId ?? asset.job;
  const jobTitle      = typeof job === "object" ? (job?.title ?? job?._id) : (job ?? "—");
  const metadata      = asset.metadata ?? {};
  const uploadedAt    = asset.createdAt ?? asset.uploadedAt;
  const fileSize      = asset.fileSize ?? asset.size;

  const reviewed = asset.reviewStatus !== "pending";

  return (
    <AdminLayout onLogout={onLogout}>
      <Breadcrumb items={["Admin", "Asset Queue", "Review"]} />

      <div className="flex items-center gap-3 mb-6">
        <button
          type="button"
          onClick={() => navigate("/admin/assets")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" /> Back to Queue
        </button>
        <span className="text-white/20">/</span>
        <p className="text-sm text-foreground font-medium truncate max-w-xs">{fileName}</p>
        <span className={`ml-auto text-xs font-medium px-2.5 py-1 rounded-full border ${statusMeta.classes}`}>
          {statusMeta.label}
        </span>
      </div>

      <div className="flex gap-6 max-w-6xl flex-col xl:flex-row">

        {/* ── Left: image preview ── */}
        <div className="flex-[3] space-y-3">
          {/* Zoom controls */}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setZoom((z) => Math.min(z + 0.25, 4))} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
              <ZoomIn className="size-4" />
            </button>
            <button type="button" onClick={() => setZoom((z) => Math.max(z - 0.25, 0.25))} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
              <ZoomOut className="size-4" />
            </button>
            <button type="button" onClick={() => setZoom(1)} className="p-1.5 rounded-lg border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors" title="Reset zoom">
              <RotateCcw className="size-4" />
            </button>
            <span className="text-xs text-muted-foreground">{Math.round(zoom * 100)}%</span>
            {fileUrl && (
              <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <ExternalLink className="size-3.5" /> Open original
              </a>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-black/40 overflow-auto flex items-center justify-center" style={{ minHeight: 400, maxHeight: 600 }}>
            {isImage && fileUrl ? (
              <img
                ref={imgRef}
                src={fileUrl}
                alt={fileName}
                style={{ transform: `scale(${zoom})`, transformOrigin: "center center", transition: "transform 0.15s ease" }}
                className="max-w-none"
              />
            ) : fileUrl ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <HardDrive className="size-12 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">{fileName}</p>
                <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1">
                  <ExternalLink className="size-3.5" /> Open file
                </a>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No preview available</p>
            )}
          </div>
        </div>

        {/* ── Right: details + review ── */}
        <div className="flex-[2] space-y-5 min-w-0">

          {/* Asset details */}
          <div className="rounded-xl border border-white/10 bg-card p-5">
            <p className="text-sm font-semibold text-foreground mb-3">Asset Details</p>
            <div>
              <DetailRow label="File name">{fileName}</DetailRow>
              <DetailRow label="Coordinator">
                <span className="flex items-center gap-1.5"><User className="size-3.5 text-muted-foreground" />{coordinatorName}</span>
              </DetailRow>
              <DetailRow label="Job">
                <span className="flex items-center gap-1.5"><Briefcase className="size-3.5 text-muted-foreground" />{jobTitle}</span>
              </DetailRow>
              {uploadedAt && (
                <DetailRow label="Uploaded">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-muted-foreground" />
                    {new Date(uploadedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </DetailRow>
              )}
              {fileSize && (
                <DetailRow label="File size">
                  <span className="flex items-center gap-1.5"><HardDrive className="size-3.5 text-muted-foreground" />{(fileSize / 1024 / 1024).toFixed(2)} MB</span>
                </DetailRow>
              )}
              {Object.keys(metadata).map((key) => (
                <DetailRow key={key} label={key}>{String(metadata[key])}</DetailRow>
              ))}
            </div>
          </div>

          {/* Consent info */}
          <div className="rounded-xl border border-white/10 bg-card p-5">
            <p className="text-sm font-semibold text-foreground mb-3">Consent</p>
            <div className="flex items-center gap-2 mb-3">
              {consentDone ? (
                <span className="flex items-center gap-1.5 text-sm text-emerald-400"><CheckCircle2 className="size-4" /> Confirmed by coordinator</span>
              ) : (
                <span className="flex items-center gap-1.5 text-sm text-red-400"><XCircle className="size-4" /> Not confirmed</span>
              )}
            </div>
            {consentPdfUrl ? (
              <a
                href={consentPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
              >
                <FileText className="size-4 text-emerald-400" />
                View Signed Consent PDF
                <ExternalLink className="size-3" />
              </a>
            ) : (
              <p className="text-xs text-muted-foreground">No consent PDF on file.</p>
            )}
          </div>

          {/* Review controls */}
          {reviewed ? (
            <div className={`rounded-xl border p-5 ${asset.status === "approved" ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"}`}>
              <p className="text-sm font-semibold text-foreground mb-1">
                {asset.status === "approved" ? "Approved" : "Rejected"}
              </p>
              {asset.status === "approved" && asset.payout != null && (
                <p className="text-sm text-muted-foreground">Payout: <span className="text-foreground font-medium">${Number(asset.payout).toFixed(2)}</span></p>
              )}
              {asset.status === "rejected" && asset.rejectionReason && (
                <p className="text-sm text-muted-foreground">Reason: <span className="text-foreground">{asset.rejectionReason}</span></p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-card p-5 space-y-5">
              <p className="text-sm font-semibold text-foreground">Review Decision</p>

              {/* Approve */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Payout Amount (USD)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={payout}
                    onChange={(e) => setPayout(e.target.value)}
                    placeholder="0.00"
                    className="flex-1 h-10 px-3 rounded-lg border border-white/10 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500/50 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={!!submitting}
                    className="flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors disabled:opacity-50 shrink-0"
                  >
                    {submitting === "approve" ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                    Approve
                  </button>
                </div>
                {job?.payRange?.min != null && job?.payRange?.max != null && (
                  <span className="text-xs text-muted-foreground">Pay range: ${job.payRange.min} – ${job.payRange.max}</span>
                )}
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/10" /></div>
                <div className="relative flex justify-center"><span className="bg-card px-2 text-xs text-muted-foreground">or</span></div>
              </div>

              {/* Reject */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Rejection Reason</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="Explain why this asset is being rejected…"
                  className="w-full px-3 py-2 rounded-lg border border-white/10 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500/50 resize-none transition-colors"
                />
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={!!submitting}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors disabled:opacity-50"
                >
                  {submitting === "reject" ? <Loader2 className="size-4 animate-spin" /> : <XCircle className="size-4" />}
                  Reject Asset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
