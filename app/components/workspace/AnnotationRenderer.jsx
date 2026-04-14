import { BboxTool } from "./BboxTool";
import { PolygonTool } from "./PolygonTool";
import { LandmarkTool } from "./LandmarkTool";
import { ClassificationTool } from "./ClassificationTool";
import { FreeTextTool } from "./FreeTextTool";

/**
 * @param {{
 *   annotationType: string,
 *   annotations: object[],
 *   setAnnotations: Function,
 *   selectedLabel: string,
 *   labels: string[],
 *   imageRef: React.MutableRefObject<HTMLImageElement|null>,
 *   selectedId: string|null,
 *   setSelectedId: Function,
 *   multiSelect?: boolean,
 * }} props
 */
export function AnnotationRenderer({
  annotationType,
  annotations,
  setAnnotations,
  selectedLabel,
  labels,
  imageRef,
  selectedId,
  setSelectedId,
  multiSelect,
}) {
  const canvasProps = { annotations, setAnnotations, selectedLabel, labels, imageRef, selectedId, setSelectedId };

  switch (annotationType) {
    case "bbox":
      return <BboxTool {...canvasProps} />;
    case "polygon":
      return <PolygonTool {...canvasProps} />;
    case "landmark":
      return <LandmarkTool {...canvasProps} />;
    case "classification":
      return (
        <ClassificationTool
          annotations={annotations}
          setAnnotations={setAnnotations}
          labels={labels}
          multiSelect={multiSelect}
        />
      );
    case "free_text":
      return (
        <FreeTextTool
          annotations={annotations}
          setAnnotations={setAnnotations}
        />
      );
    default:
      return (
        <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
          Unsupported annotation type: <strong className="ml-1">{annotationType}</strong>
        </div>
      );
  }
}
