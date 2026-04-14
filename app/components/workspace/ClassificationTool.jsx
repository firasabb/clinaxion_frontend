import { LABEL_COLOR } from "./labelColors";

/**
 * @param {{
 *   annotations: object[],
 *   setAnnotations: Function,
 *   labels: string[],
 *   multiSelect?: boolean,
 * }} props
 */
export function ClassificationTool({ annotations, setAnnotations, labels, multiSelect = false }) {
  const selected = new Set(annotations.filter((a) => a.type === "classification").map((a) => a.label));

  const toggle = (label) => {
    if (multiSelect) {
      if (selected.has(label)) {
        setAnnotations((prev) => prev.filter((a) => !(a.type === "classification" && a.label === label)));
      } else {
        setAnnotations((prev) => [...prev, { id: crypto.randomUUID(), type: "classification", label }]);
      }
    } else {
      // single-select — replace
      setAnnotations([{ id: crypto.randomUUID(), type: "classification", label }]);
    }
  };

  if (labels.length <= 5) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4">
        {labels.map((label, i) => {
          const color = LABEL_COLOR(label, labels);
          const isOn = selected.has(label);
          return (
            <button
              key={label}
              type="button"
              onClick={() => toggle(label)}
              className={`rounded-xl border px-4 py-5 text-sm font-medium transition-all ${
                isOn
                  ? "border-transparent text-white"
                  : "border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
              }`}
              style={isOn ? { background: color + "30", borderColor: color, color } : {}}
            >
              {label}
            </button>
          );
        })}
      </div>
    );
  }

  // scrollable checkbox list for > 5 labels
  return (
    <div className="overflow-y-auto max-h-80 space-y-1 p-3">
      {labels.map((label) => {
        const color = LABEL_COLOR(label, labels);
        const isOn = selected.has(label);
        return (
          <label
            key={label}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
              isOn ? "bg-white/5" : "hover:bg-white/5"
            }`}
          >
            <span
              className="size-4 rounded border flex items-center justify-center shrink-0 transition-colors"
              style={isOn ? { background: color, borderColor: color } : { borderColor: "rgba(255,255,255,0.2)" }}
            >
              {isOn && (
                <svg viewBox="0 0 10 10" className="size-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="1.5,5 4,7.5 8.5,2.5" />
                </svg>
              )}
            </span>
            <input type="checkbox" className="sr-only" checked={isOn} onChange={() => toggle(label)} />
            <span className="text-sm text-foreground">{label}</span>
          </label>
        );
      })}
    </div>
  );
}
