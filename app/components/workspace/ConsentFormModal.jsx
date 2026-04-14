import { useState } from "react";
import { toast } from "sonner";
import { X, Loader2, FileText, CheckCircle2, Download } from "lucide-react";
import { apiFetch } from "../../lib/apiFetch";

const BACKEND = () => (import.meta.env.VITE_BACKEND ?? "").replace(/\/$/, "");

const inputClass = "w-full h-10 px-3 rounded-lg border border-white/10 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";

function DynamicField({ field, value, onChange }) {
  if (field.type === "checkbox") {
    return (
      <label className="flex items-start gap-3 cursor-pointer group">
        <span
          onClick={() => onChange(!value)}
          className="mt-0.5 size-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          style={value
            ? { background: "var(--color-primary, #8b5cf6)", borderColor: "var(--color-primary, #8b5cf6)" }
            : { borderColor: "rgba(255,255,255,0.2)" }
          }
        >
          {value && (
            <svg viewBox="0 0 10 10" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="1.5,5 4,7.5 8.5,2.5" />
            </svg>
          )}
        </span>
        <input type="checkbox" className="sr-only" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span className="text-sm text-foreground">{field.label}{field.required && <span className="text-red-400 ml-0.5">*</span>}</span>
      </label>
    );
  }

  if (field.type === "date") {
    return (
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">
          {field.label}{field.required && <span className="text-red-400 ml-0.5">*</span>}
        </label>
        <input type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">
          {field.label}{field.required && <span className="text-red-400 ml-0.5">*</span>}
        </label>
        <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg border border-white/10 bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors" />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">
        {field.label}{field.required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input type="text" value={value ?? ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </div>
  );
}

/**
 * @param {{ prerequisite: object, onClose: () => void, onCompleted: () => void }} props
 */
export function ConsentFormModal({ prerequisite, onClose, onCompleted }) {
  const fields = Array.isArray(prerequisite.config?.fields) ? prerequisite.config.fields : [];
  const contentText = prerequisite.config?.Content ?? prerequisite.config?.content ?? null;

  const [signedName, setSignedName]           = useState("");
  const [initials, setInitials]               = useState("");
  const [providerName, setProviderName]       = useState("");
  const [officeName, setOfficeName]           = useState("");
  const [officePhone, setOfficePhone]         = useState("");
  const [officeLocation, setOfficeLocation]   = useState("");
  const [fieldValues, setFieldValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.id, f.type === "checkbox" ? false : ""]))
  );
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone]             = useState(false);
  const [pdfUrl, setPdfUrl]         = useState(null);
  const [downloaded, setDownloaded] = useState(false);

  const setField = (id, val) => setFieldValues((prev) => ({ ...prev, [id]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!signedName.trim()) { toast.error("Full name is required"); return; }
    if (signedName.trim().split(/\s+/).length < 2) { toast.error("Please enter your full name (at least two words)"); return; }

    for (const field of fields) {
      if (field.required) {
        const val = fieldValues[field.id];
        if (field.type === "checkbox" && val !== true) { toast.error(`"${field.label}" must be checked`); return; }
        if (field.type !== "checkbox" && (!val && val !== 0)) { toast.error(`"${field.label}" is required`); return; }
      }
    }

    setSubmitting(true);
    try {
      const res = await apiFetch(`${BACKEND()}/api/prerequisites/${prerequisite._id}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signedName:     signedName.trim(),
          initials:       initials.trim() || null,
          providerName:   providerName.trim() || null,
          officeName:     officeName.trim() || null,
          officePhone:    officePhone.trim() || null,
          officeLocation: officeLocation.trim() || null,
          ...fieldValues,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? "Failed to submit consent form");
      }

      const data = await res.json().catch(() => ({}));
      setPdfUrl(data.pdfUrl ?? null);
      setDone(true);
    } catch (err) {
      toast.error(err.message || "Failed to submit consent form");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-card border border-white/10 rounded-2xl p-10 flex flex-col items-center gap-4 max-w-sm w-full text-center">
          <CheckCircle2 className="size-14 text-emerald-400" />
          <h2 className="text-lg font-semibold text-foreground">Consent Generated</h2>
          <p className="text-sm text-muted-foreground">You need to use this consent form for each patient before uploading any x-rays, photos, scans, or other medical images.</p>

          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              onClick={() => setDownloaded(true)}
              className="mt-2 w-full flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Download className="size-4" />
              Download Consent Form
            </a>
          )}

          <button
            type="button"
            disabled={!downloaded}
            onClick={() => { onCompleted(); onClose(); }}
            className="w-full px-6 py-2.5 rounded-lg border border-white/10 text-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors disabled:opacity-30 disabled:pointer-events-none"
          >
            Continue
          </button>

          {!downloaded && (
            <p className="text-xs text-muted-foreground -mt-1">Please download the form before continuing.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <FileText className="size-4 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">{prerequisite.title}</h2>
              <p className="text-xs text-muted-foreground">Consent Form</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* Description */}
          {prerequisite.description && (
            <p className="text-sm text-muted-foreground">{prerequisite.description}</p>
          )}

          {/* Content block */}
          {contentText && (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{contentText}</p>
            </div>
          )}

          {/* Dynamic fields */}
          {fields.length > 0 && (
            <div className="space-y-4">
              {fields.map((field) => (
                <DynamicField
                  key={field.id}
                  field={field}
                  value={fieldValues[field.id]}
                  onChange={(val) => setField(field.id, val)}
                />
              ))}
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-white/10" />

          {/* Office / Provider section */}

          <div className="space-y-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Provider & Office</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Provider Name</label>
                <input type="text" value={providerName} onChange={(e) => setProviderName(e.target.value)} placeholder="Dr. Jane Smith" className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Office Name</label>
                <input type="text" value={officeName} onChange={(e) => setOfficeName(e.target.value)} placeholder="City Dental Clinic" className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Office Phone</label>
                <input type="tel" value={officePhone} onChange={(e) => setOfficePhone(e.target.value)} placeholder="+1 (555) 000-0000" className={inputClass} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Office Location</label>
                <input type="text" value={officeLocation} onChange={(e) => setOfficeLocation(e.target.value)} placeholder="123 Main St, City, State" className={inputClass} />
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-white/10" />

          {/* Signature section */}
          <div className="space-y-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Signature</p>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={signedName}
                onChange={(e) => setSignedName(e.target.value)}
                placeholder="First Last"
                className={inputClass}
              />
              <p className="text-xs text-muted-foreground">Must match your legal full name (at least two words).</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Initials</label>
              <input
                type="text"
                value={initials}
                onChange={(e) => setInitials(e.target.value)}
                placeholder="e.g. J.D."
                className={`${inputClass} max-w-[120px]`}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-primary to-accent text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? <><Loader2 className="size-4 animate-spin" /> Submitting…</> : "Sign & Submit"}
          </button>
        </form>
      </div>
    </div>
  );
}
