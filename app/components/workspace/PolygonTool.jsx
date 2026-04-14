import { useEffect, useRef, useState } from "react";
import { Stage, Layer, Line, Circle, Text } from "react-konva";
import { useStageSize } from "./useStageSize";
import { LABEL_COLOR } from "./labelColors";

const CLOSE_THRESHOLD = 10; // px

export function PolygonTool({ annotations, setAnnotations, selectedLabel, labels, imageRef, selectedId, setSelectedId }) {
  const { stageSize, containerRef } = useStageSize(imageRef);
  const [inProgress, setInProgress] = useState(null); // { points: [[px,py],...], cursor: [px,py] }

  const { w: sw, h: sh } = stageSize;

  const toNorm = (pts) => pts.map(([px, py]) => [px / sw, py / sh]);
  const toPx = (pts) => pts.map(([nx, ny]) => [nx * sw, ny * sh]);
  const flatPx = (pts) => pts.flatMap(([x, y]) => [x, y]);

  const isNearFirst = (cursor, pts) => {
    if (!pts.length) return false;
    const [fx, fy] = pts[0];
    return Math.hypot(cursor[0] - fx, cursor[1] - fy) < CLOSE_THRESHOLD;
  };

  const handleClick = (e) => {
    if (e.target !== e.target.getStage()) return;
    const pos = e.target.getStage().getPointerPosition();
    const pt = [pos.x, pos.y];

    if (!inProgress) {
      setInProgress({ points: [pt], cursor: pt });
      return;
    }

    const pts = inProgress.points;
    if (pts.length >= 3 && isNearFirst(pt, pts)) {
      // close polygon
      setAnnotations((prev) => [
        ...prev,
        { id: crypto.randomUUID(), type: "polygon", label: selectedLabel, points: toNorm(pts) },
      ]);
      setInProgress(null);
    } else {
      setInProgress((p) => ({ ...p, points: [...p.points, pt] }));
    }
  };

  const handleMouseMove = (e) => {
    if (!inProgress) return;
    const pos = e.target.getStage().getPointerPosition();
    setInProgress((p) => ({ ...p, cursor: [pos.x, pos.y] }));
  };

  return (
    <div ref={containerRef} className="w-full h-full">
      {sw > 0 && sh > 0 && (
        <Stage
          width={sw} height={sh}
          onClick={handleClick}
          onMouseMove={handleMouseMove}
          style={{ cursor: "crosshair" }}
        >
          <Layer>
            {/* finalized polygons */}
            {annotations.filter((a) => a.type === "polygon").map((ann) => {
              const pxPts = toPx(ann.points);
              const color = LABEL_COLOR(ann.label, labels);
              const isSelected = ann.id === selectedId;
              return (
                <React.Fragment key={ann.id}>
                  <Line
                    points={flatPx(pxPts)}
                    closed
                    stroke={color}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    fill={color + "20"}
                    onClick={() => setSelectedId(ann.id)}
                  />
                  <Text
                    x={pxPts[0][0]} y={Math.max(0, pxPts[0][1] - 16)}
                    text={ann.label}
                    fontSize={11}
                    fill={color}
                  />
                </React.Fragment>
              );
            })}

            {/* in-progress polygon */}
            {inProgress && inProgress.points.length > 0 && (() => {
              const pts = inProgress.points;
              const color = LABEL_COLOR(selectedLabel, labels);
              const canClose = pts.length >= 3 && isNearFirst(inProgress.cursor, pts);
              const previewPts = [...flatPx(pts), inProgress.cursor[0], inProgress.cursor[1]];
              return (
                <>
                  <Line
                    points={previewPts}
                    stroke={color}
                    strokeWidth={1.5}
                    dash={[4, 3]}
                    listening={false}
                  />
                  {pts.map(([x, y], i) => (
                    <Circle
                      key={i}
                      x={x} y={y} radius={4}
                      fill={i === 0 && canClose ? color : color + "80"}
                      stroke={color}
                      strokeWidth={1}
                    />
                  ))}
                </>
              );
            })()}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

import React from "react";
