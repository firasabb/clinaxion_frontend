import { useState } from "react";
import { Undo2, Trash2 } from "lucide-react";
import { LABEL_COLOR } from "./labelColors";

const CANVAS_TYPES = ["bbox", "polygon", "landmark"];

/**
 * @param {{
 *   annotationType: string,
 *   labels: string[],
 *   selectedLabel: string,
 *   setSelectedLabel: Function,
 *   annotations: object[],
 *   onUndo: Function,
 *   onClearAll: Function,
 * }} props
 */
export function AnnotationToolbar({ annotationType, labels, selectedLabel, setSelectedLabel, annotations, onUndo, onClearAll }) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!CANVAS_TYPES.includes(annotationType)) return null;

  const count = annotations.filter((a) => ["bbox", "polygon", "landmark"].includes(a.type)).length;

  const handleClear = () => {
    if (confirmClear) {
      onClearAll();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
    }
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Label selector */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {labels.map((label, i) => {
          const color = LABEL_COLOR(label, labels);
          const isActive = selectedLabel === label;
          return (
            <button
              key={label}
              type="button"
              title={`${i < 9 ? `[${i + 1}]` : ""} ${label}`}
              onClick={() => setSelectedLabel(label)}
              className="px-3 py-1 rounded-full text-xs font-medium transition-all border"
              style={
                isActive
                  ? { background: color + "25", borderColor: color, color }
                  : { borderColor: "rgba(255,255,255,0.1)", color: "#a1a1aa" }
              }
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {/* Count badge */}
        {count > 0 && (
          <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
            {count} annotation{count !== 1 ? "s" : ""}
          </span>
        )}

        {/* Undo */}
        <button
          type="button"
          onClick={onUndo}
          disabled={annotations.length === 0}
          title="Undo [U]"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 border border-white/10 transition-colors disabled:opacity-30"
        >
          <Undo2 className="size-3.5" /> Undo
        </button>

        {/* Clear all */}
        <button
          type="button"
          onClick={handleClear}
          onBlur={() => setConfirmClear(false)}
          disabled={annotations.length === 0}
          title="Clear all [C]"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-colors disabled:opacity-30 ${
            confirmClear
              ? "text-red-400 border-red-500/40 bg-red-500/10 hover:bg-red-500/15"
              : "text-muted-foreground border-white/10 hover:text-foreground hover:bg-white/5"
          }`}
        >
          <Trash2 className="size-3.5" />
          {confirmClear ? "Confirm?" : "Clear"}
        </button>
      </div>
    </div>
  );
}
