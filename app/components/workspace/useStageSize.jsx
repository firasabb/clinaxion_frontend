import { useEffect, useRef, useState } from "react";

/**
 * Observes the rendered pixel dimensions of the image element
 * and keeps the Konva stage in sync.
 * @param {React.MutableRefObject<HTMLImageElement|null>} imageRef
 */
export function useStageSize(imageRef) {
  const containerRef = useRef(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const update = () => {
      const img = imageRef?.current;
      if (img) {
        const rect = img.getBoundingClientRect();
        setStageSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };

    update();

    const ro = new ResizeObserver(update);
    if (imageRef?.current) ro.observe(imageRef.current);

    return () => ro.disconnect();
  }, [imageRef]);

  return { stageSize, containerRef };
}
