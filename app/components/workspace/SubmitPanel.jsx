import { DollarSign } from "lucide-react";

const CONFIDENCE_LABELS = {
  1: "Very unsure",
  2: "Unsure",
  3: "Neutral",
  4: "Confident",
  5: "Very confident",
};

const MAX_NOTES = 300;

/**
 * @param {{
 *   payRange?: { min: number, max: number },
 *   confidence: number,
 *   setConfidence: Function,
 *   notes: string,
 *   setNotes: Function,
 *   annotations: object[],
 *   submitting: boolean,
 *   onSubmit: Function,
 *   error?: string,
 * }} props
 */
export function SubmitPanel({ payRange, confidence, setConfidence, notes, setNotes, annotations, submitting, onSubmit, error }) {
  const canSubmit = annotations.length > 0 && confidence >= 1 && !submitting;

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Pay range */}
      {payRange && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <DollarSign className="size-3.5 text-emerald-400 shrink-0" />
          <span className="text-xs text-emerald-400">
            ${payRange.min?.toFixed(2)} – ${payRange.max?.toFixed(2)} per submission
          </span>
        </div>
      )}

      {/* Confidence slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Confidence</label>
          <span className="text-xs text-foreground font-medium">{confidence} — {CONFIDENCE_LABELS[confidence]}</span>
        </div>
        <input
          type="range"
          min={1} max={5} step={1}
          value={confidence}
          onChange={(e) => setConfidence(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1.5 flex-1">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Notes (optional)</label>
        <textarea
          rows={3}
          value={notes}
          maxLength={MAX_NOTES}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional comments for the reviewer…"
          className="w-full px-3 py-2 rounded-lg border border-white/10 bg-zinc-900 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none transition-colors"
        />
        <p className="text-xs text-muted-foreground text-right">{notes.length} / {MAX_NOTES}</p>
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{error}</p>
      )}

      {/* Submit */}
      <button
        type="button"
        onClick={onSubmit}
        disabled={!canSubmit}
        className="w-full py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary to-accent text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {submitting ? "Submitting…" : "Submit for Review"}
      </button>

      {annotations.length === 0 && (
        <p className="text-xs text-muted-foreground text-center -mt-2">
          Add at least one annotation to submit
        </p>
      )}
    </div>
  );
}
