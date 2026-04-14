import { Stage, Layer, Circle, Text } from "react-konva";
import { useStageSize } from "./useStageSize";
import { LABEL_COLOR } from "./labelColors";

/**
 * Labels array defines the named landmarks in order.
 * Clicks place the next unplaced point in sequence.
 * Points can be dragged to reposition.
 */
export function LandmarkTool({ annotations, setAnnotations, labels, imageRef, selectedId, setSelectedId }) {
  const { stageSize, containerRef } = useStageSize(imageRef);
  const { w: sw, h: sh } = stageSize;

  const placed = annotations.filter((a) => a.type === "landmark");
  const nextIdx = placed.length; // index of next label to place
  const isComplete = nextIdx >= labels.length;

  const handleClick = (e) => {
    if (isComplete) return;
    if (e.target !== e.target.getStage()) return;
    const pos = e.target.getStage().getPointerPosition();
    const label = labels[nextIdx];
    setAnnotations((prev) => [
      ...prev,
      { id: crypto.randomUUID(), type: "landmark", label, x: pos.x / sw, y: pos.y / sh },
    ]);
  };

  const handleDragEnd = (ann, e) => {
    const node = e.target;
    setAnnotations((prev) =>
      prev.map((a) => a.id === ann.id ? { ...a, x: node.x() / sw, y: node.y() / sh } : a)
    );
  };

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {/* next label tooltip */}
      {!isComplete && (
        <div className="absolute top-2 left-2 z-10 text-xs px-2 py-1 rounded-full bg-black/60 text-white pointer-events-none">
          Next: <span className="font-semibold">{labels[nextIdx]}</span>
        </div>
      )}
      {isComplete && (
        <div className="absolute top-2 left-2 z-10 text-xs px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 pointer-events-none">
          All landmarks placed
        </div>
      )}

      {sw > 0 && sh > 0 && (
        <Stage
          width={sw} height={sh}
          onClick={handleClick}
          style={{ cursor: isComplete ? "default" : "crosshair" }}
        >
          <Layer>
            {placed.map((ann) => {
              const px = ann.x * sw;
              const py = ann.y * sh;
              const color = LABEL_COLOR(ann.label, labels);
              const isSelected = ann.id === selectedId;
              return (
                <React.Fragment key={ann.id}>
                  <Circle
                    x={px} y={py} radius={isSelected ? 7 : 5}
                    fill={color}
                    stroke={isSelected ? "#fff" : color + "80"}
                    strokeWidth={isSelected ? 2 : 1}
                    draggable
                    onClick={() => setSelectedId(ann.id)}
                    onDragEnd={(e) => handleDragEnd(ann, e)}
                  />
                  <Text
                    x={px + 9} y={py - 8}
                    text={ann.label}
                    fontSize={11}
                    fill={color}
                  />
                </React.Fragment>
              );
            })}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

import React from "react";
