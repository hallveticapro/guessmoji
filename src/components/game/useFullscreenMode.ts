import { useCallback, useEffect, useState } from "react";

export function useFullscreenMode() {
  const [isFullscreen, setIsFullscreen] = useState(
    () =>
      typeof document !== "undefined" && Boolean(document.fullscreenElement),
  );
  const [available, setAvailable] = useState(
    () =>
      typeof document !== "undefined" && Boolean(document.fullscreenEnabled),
  );
  const [denied, setDenied] = useState(false);

  const toggleFullscreenMode = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled)
        await document.documentElement.requestFullscreen();
      else {
        setDenied(true);
        return;
      }
      setDenied(false);
    } catch {
      setDenied(true);
    } finally {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
  }, []);

  useEffect(() => {
    function sync() {
      setAvailable(Boolean(document.fullscreenEnabled));
      setIsFullscreen(Boolean(document.fullscreenElement));
      setDenied(false);
    }
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);

  return { isFullscreen, available, denied, toggleFullscreenMode };
}
