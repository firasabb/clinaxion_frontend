import { useEffect, useRef, useState } from "react";
import { Stage, Layer, Rect, Text, Transformer } from "react-konva";
import { useStageSize } from "./useStageSize";
import { LABEL_COLOR } from "./labelColors";

/**
 * @param {{
 *   annotations: object[],
 *   setAnnotations: Function,
 *   selectedLabel: string,
 *   labels: string[],
 *   imageRef: React.MutableRefObject<HTMLImageElement|null>,
 *   selectedId: string|null,
 *   setSelectedId: Function,
 * }} props
 */
export function BboxTool({ annotations, setAnnotations, selectedLabel, labels, imageRef, selectedId, setSelectedId }) {
  const { stageSize, containerRef } = useStageSize(imageRef);
  const [drawing, setDrawing] = useState(null); // {x,y,w,h} in pixels during drag
  const transformerRef = useRef(null);
  const stageRef = useRef(null);
  const shapeRefs = useRef({});

  const { w: sw, h: sh } = stageSize;

  // sync transformer to selected shape
  useEffect(() => {
    if (!transformerRef.current) return;
    if (selectedId) {
      const node = shapeRefs.current[selectedId];
      if (node) {
        transformerRef.current.nodes([node]);
        transformerRef.current.getLayer()?.batchDraw();
      }
    } else {
      transformerRef.current.nodes([]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selectedId, annotations]);

  const toNorm = (px, py, pw, ph) => ({
    x: px / sw,
    y: py / sh,
    w: pw / sw,
    h: ph / sh,
  });

  const toPx = (ann) => ({
    x: ann.x * sw,
    y: ann.y * sh,
    w: ann.w * sw,
    h: ann.h * sh,
  });

  const handleMouseDown = (e) => {
    if (e.target !== e.target.getStage()) return; // clicked existing shape
    setSelectedId(null);
    const pos = e.target.getStage().getPointerPosition();
    setDrawing({ x: pos.x, y: pos.y, w: 0, h: 0 });
  };

  const handleMouseMove = (e) => {
    if (!drawing) return;
    const pos = e.target.getStage().getPointerPosition();
    setDrawing((d) => ({ ...d, w: pos.x - d.x, h: pos.y - d.y }));
  };

  const handleMouseUp = () => {
    if (!drawing) return;
    const { x, y, w, h } = drawing;
    const absW = Math.abs(w), absH = Math.abs(h);
    if (absW >= 10 && absH >= 10) {
      const nx = w < 0 ? x + w : x;
      const ny = h < 0 ? y + h : y;
      const norm = toNorm(nx, ny, absW, absH);
      setAnnotations((prev) => [
        ...prev,
        { id: crypto.randomUUID(), type: "bbox", label: selectedLabel, ...norm },
      ]);
    }
    setDrawing(null);
  };

  const handleTransformEnd = (ann, node) => {
    const scaleX = node.scaleX(), scaleY = node.scaleY();
    node.scaleX(1); node.scaleY(1);
    const norm = toNorm(node.x(), node.y(), node.width() * scaleX, node.height() * scaleY);
    setAnnotations((prev) => prev.map((a) => a.id === ann.id ? { ...a, ...norm } : a));
  };

  const handleDragEnd = (ann, node) => {
    const norm = toNorm(node.x(), node.y(), ann.w * sw, ann.h * sh);
    setAnnotations((prev) => prev.map((a) => a.id === ann.id ? { ...a, x: norm.x, y: norm.y } : a));
  };

  return (
    <div ref={containerRef} className="w-full h-full">
      {sw > 0 && sh > 0 && (
        <Stage
          ref={stageRef}
          width={sw}
          height={sh}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          style={{ cursor: "crosshair" }}
        >
          <Layer>
            {annotations.filter((a) => a.type === "bbox").map((ann) => {
              const { x, y, w, h } = toPx(ann);
              const color = LABEL_COLOR(ann.label, labels);
              const isSelected = ann.id === selectedId;
              return (
                <React.Fragment key={ann.id}>
                  <Rect
                    ref={(el) => { if (el) shapeRefs.current[ann.id] = el; }}
                    x={x} y={y} width={w} height={h}
                    stroke={color}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                    fill={color + "20"}
                    draggable
                    onClick={() => setSelectedId(ann.id)}
                    onDragEnd={(e) => handleDragEnd(ann, e.target)}
                    onTransformEnd={(e) => handleTransformEnd(ann, e.target)}
                  />
                  <Text
                    x={x} y={Math.max(0, y - 16)}
                    text={ann.label}
                    fontSize={11}
                    fill={color}
                    padding={2}
                  />
                </React.Fragment>
              );
            })}

            {/* live preview */}
            {drawing && (
              <Rect
                x={drawing.w < 0 ? drawing.x + drawing.w : drawing.x}
                y={drawing.h < 0 ? drawing.y + drawing.h : drawing.y}
                width={Math.abs(drawing.w)}
                height={Math.abs(drawing.h)}
                stroke={LABEL_COLOR(selectedLabel, labels)}
                strokeWidth={1.5}
                dash={[4, 3]}
                fill={LABEL_COLOR(selectedLabel, labels) + "15"}
                listening={false}
              />
            )}

            <Transformer
              ref={transformerRef}
              rotateEnabled={false}
              boundBoxFunc={(oldBox, newBox) =>
                newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
              }
            />
          </Layer>
        </Stage>
      )}
    </div>
  );
}

// React must be in scope for <React.Fragment>
import React from "react";
