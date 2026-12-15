import { useCallback, useEffect, useState, type RefObject } from "react";

export function useFullscreenMode(target: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [available, setAvailable] = useState(
    () =>
      typeof document !== "undefined" && Boolean(document.fullscreenEnabled),
  );
  const [denied, setDenied] = useState(false);

  const toggleFullscreenMode = useCallback(async () => {
    try {
      const element = target.current;
      if (!element || !document.fullscreenEnabled) {
        setDenied(true);
        return;
      }
      if (document.fullscreenElement === element)
        await document.exitFullscreen();
      else await element.requestFullscreen();
      setDenied(false);
    } catch {
      setDenied(true);
    } finally {
      setIsFullscreen(
        Boolean(
          target.current && document.fullscreenElement === target.current,
        ),
      );
    }
  }, [target]);

  useEffect(() => {
    function sync() {
      setAvailable(Boolean(document.fullscreenEnabled));
      setIsFullscreen(
        Boolean(
          target.current && document.fullscreenElement === target.current,
        ),
      );
      setDenied(false);
    }
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
    };
  }, [target]);

  return { isFullscreen, available, denied, toggleFullscreenMode };
}
