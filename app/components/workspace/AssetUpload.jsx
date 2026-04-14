import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { X, Upload, FileImage, FileVideo, File, Loader2, CheckCircle2 } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

function FileIcon({ type }) {
  if (type?.startsWith("image/")) return <FileImage className="size-8 text-primary" />;
  if (type?.startsWith("video/")) return <FileVideo className="size-8 text-primary" />;
  return <File className="size-8 text-primary" />;
}

function MetaField({ field, value, onChange }) {
  const base = "w-full px-3 rounded-lg border border-white/10 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";

  if (field.type === "textarea") {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || ""}
        required={field.required}
        rows={3}
        className={`${base} py-2 resize-none`}
      />
    );
  }

  if (field.type === "select") {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={field.required}
        className={`${base} h-10 cursor-pointer`}
      >
        <option value="">Select…</option>
        {(field.options ?? []).map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    );
  }

  return (
    <input
      type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder || ""}
      required={field.required}
      className={`${base} h-10`}
    />
  );
}

/** @param {{ taskId: string, jobId: string, onClose: () => void }} props */
export function AssetUpload({ taskId, jobId, onClose }) {
  const navigate = useNavigate();

  const [file, setFile]           = useState(null);
  const [preview, setPreview]     = useState(null);
  const [schema, setSchema]       = useState([]);
  const [metadata, setMetadata]   = useState({});
  const [uploading, setUploading]       = useState(false);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [done, setDone]           = useState(false);
  const [loadingSchema, setLoadingSchema] = useState(!!jobId);

  // Fetch metadataSchema from job
  useEffect(() => {
    if (!jobId) { setLoadingSchema(false); return; }
    apiFetch(`${BACKEND()}/api/jobs/${jobId}`)
      .then((r) => r.ok ? r.json() : {})
      .then((d) => {
        const job = d?.job ?? d;
        const s = Array.isArray(job?.metadataSchema) ? job.metadataSchema : [];
        setSchema(s);
        const defaults = {};
        s.forEach((f) => { defaults[f.id] = ""; });
        setMetadata(defaults);
      })
      .catch(() => {})
      .finally(() => setLoadingSchema(false));
  }, [jobId]);

  // Build preview URL
  useEffect(() => {
    if (!file) { setPreview(null); return; }
    if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreview(null);
  }, [file]);

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/*": [],
      "video/*": [],
      "application/pdf": [".pdf"],
    },
  });

  const setMeta = (id, val) => setMetadata((prev) => ({ ...prev, [id]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error("Please select a file"); return; }
    if (!consentConfirmed) { toast.error("Please confirm that consent was taken and the form was signed"); return; }

    // Check required metadata fields
    for (const f of schema) {
      if (f.required && !metadata[f.id]) {
        toast.error(`"${f.label}" is required`);
        return;
      }
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (taskId) fd.append("taskId", taskId);
      if (jobId)  fd.append("jobId", jobId);
      fd.append("metadata", JSON.stringify(metadata));

      const res = await apiFetch(`${BACKEND()}/api/assets/upload`, {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Upload failed");
      }

      toast.success("Asset uploaded");
      setDone(true);
    } catch (err) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (done) {
    return (
      <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-card border border-white/10 rounded-2xl p-10 flex flex-col items-center gap-4 max-w-sm w-full text-center">
          <CheckCircle2 className="size-14 text-emerald-400" />
          <h2 className="text-lg font-semibold text-foreground">Upload complete!</h2>
          <p className="text-sm text-muted-foreground">Your asset has been submitted successfully.</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <h2 className="text-base font-semibold text-foreground">Upload Asset</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 overflow-hidden">
          {/* Left — dropzone / preview (2/3) */}
          <div className="flex-[2] p-6 flex flex-col gap-4 overflow-y-auto border-r border-white/10">
            {!file ? (
              /* Dropzone */
              <div
                {...getRootProps()}
                className={`flex-1 min-h-[260px] rounded-xl border-2 border-dashed transition-colors flex flex-col items-center justify-center gap-3 cursor-pointer select-none ${
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-white/15 hover:border-white/30 hover:bg-white/[0.02]"
                }`}
              >
                <input {...getInputProps()} />
                <div className="size-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Upload className="size-7 text-primary" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {isDragActive ? "Drop file here" : "Drag & drop or click to browse"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">PNG, JPEG, DICOM, WEBP</p>
                </div>
              </div>
            ) : (
              /* File selected — show preview */
              <div className="flex flex-col gap-3">
                {preview && file.type.startsWith("image/") ? (
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black/30 flex items-center justify-center" style={{ minHeight: 260 }}>
                    <img src={preview} alt="preview" className="max-h-[420px] max-w-full object-contain" />
                  </div>
                ) : preview && file.type.startsWith("video/") ? (
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black/30">
                    <video src={preview} controls className="w-full max-h-[420px]" />
                  </div>
                ) : (
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] flex flex-col items-center justify-center gap-3 py-16">
                    <FileIcon type={file.type} />
                    <p className="text-sm font-medium text-foreground">{file.name}</p>
                  </div>
                )}

                <div className="flex items-center justify-between px-1">
                  <p className="text-xs text-muted-foreground">{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <button
                    type="button"
                    onClick={() => { setFile(null); setPreview(null); }}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right — metadata + submit (1/3) */}
          <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto">
            <p className="text-sm font-semibold text-foreground shrink-0">Metadata</p>

            {loadingSchema ? (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="size-4 animate-spin" /> Loading fields…
              </div>
            ) : schema.length === 0 ? (
              <p className="text-xs text-muted-foreground">No metadata fields required.</p>
            ) : (
              <div className="space-y-4">
                {schema.map((field) => (
                  <div key={field.id} className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      {field.label}
                      {field.required && <span className="text-red-400 ml-0.5">*</span>}
                    </label>
                    <MetaField
                      field={field}
                      value={metadata[field.id] ?? ""}
                      onChange={(val) => setMeta(field.id, val)}
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-auto pt-4 space-y-3 shrink-0">
              {/* Consent checkbox */}
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" className="sr-only" checked={consentConfirmed} onChange={(e) => setConsentConfirmed(e.target.checked)} />
                <span
                  className="mt-0.5 size-5 rounded border flex items-center justify-center shrink-0 transition-colors"
                  style={consentConfirmed
                    ? { background: "var(--color-primary, #8b5cf6)", borderColor: "var(--color-primary, #8b5cf6)" }
                    : { borderColor: "rgba(255,255,255,0.2)" }
                  }
                >
                  {consentConfirmed && (
                    <svg viewBox="0 0 10 10" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="1.5,5 4,7.5 8.5,2.5" />
                    </svg>
                  )}
                </span>
                <span className="text-xs text-muted-foreground leading-relaxed">
                  Consent was taken, and consent form was signed by patient.
                </span>
              </label>

              <button
                type="submit"
                disabled={uploading || !file || !consentConfirmed}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <><Loader2 className="size-4 animate-spin" /> Uploading…</>
                ) : (
                  <><Upload className="size-4" /> Upload Asset</>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
