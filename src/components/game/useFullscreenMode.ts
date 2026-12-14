import { useCallback, useEffect, useState } from "react";

export function useFullscreenMode() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [available, setAvailable] = useState(false);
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
    const id = window.setTimeout(sync, 0);
    document.addEventListener("fullscreenchange", sync);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);

  return { isFullscreen, available, denied, toggleFullscreenMode };
}
