const MAX_NOTES = 300;

/**
 * @param {{
 *   annotations: object[],
 *   setAnnotations: Function,
 * }} props
 */
export function FreeTextTool({ annotations, setAnnotations }) {
  const current = annotations.find((a) => a.type === "free_text") ?? {
    type: "free_text", findings: "", severity: "normal", quality: "acceptable",
  };

  const update = (patch) => {
    setAnnotations([{ ...current, ...patch, id: current.id ?? crypto.randomUUID() }]);
  };

  const inputClass = "w-full px-3 py-2 rounded-lg border border-white/10 bg-zinc-900 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors";

  return (
    <div className="space-y-4 p-4">
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Findings <span className="text-red-400">*</span>
        </label>
        <textarea
          rows={5}
          value={current.findings}
          maxLength={MAX_NOTES}
          onChange={(e) => update({ findings: e.target.value })}
          placeholder="Describe your clinical findings…"
          className={`${inputClass} resize-none`}
        />
        <p className="text-xs text-muted-foreground text-right">{current.findings.length} / {MAX_NOTES}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Severity</label>
          <select
            value={current.severity}
            onChange={(e) => update({ severity: e.target.value })}
            className={`${inputClass} cursor-pointer`}
          >
            <option value="normal">Normal</option>
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Quality</label>
          <select
            value={current.quality}
            onChange={(e) => update({ quality: e.target.value })}
            className={`${inputClass} cursor-pointer`}
          >
            <option value="acceptable">Acceptable</option>
            <option value="poor">Poor — exclude</option>
          </select>
        </div>
      </div>

      {current.quality === "poor" && (
        <p className="text-xs text-amber-400 bg-amber-500/10 rounded-lg px-3 py-2">
          This submission will be flagged as low quality and excluded from training data.
        </p>
      )}
    </div>
  );
}
