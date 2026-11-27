import { useLayoutEffect, useRef, type RefObject } from "react";

/** The still jacket stays below this overlay, including while the first frame is decoded. */
export function MotionJacket({ src, replay }: { src: string; replay: RefObject<((hover?: boolean) => void) | null> }) {
  const ref = useRef<HTMLVideoElement>(null);
  useLayoutEffect(() => {
    const video = ref.current!;
    let pending: number | undefined;
    let attempt = 0;
    let failed = false;
    const hide = () => {
      if (pending !== undefined) video.cancelVideoFrameCallback(pending);
      pending = undefined;
      video.removeAttribute("data-frame");
    };
    const present = () => {
      if (pending !== undefined || video.hasAttribute("data-frame")) return;
      if (video.requestVideoFrameCallback) {
        pending = video.requestVideoFrameCallback(() => {
          pending = undefined;
          video.dataset.frame = "";
        });
      } else {
        video.dataset.frame = "";
      }
    };
    const release = () => {
      attempt++;
      hide();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
    const onError = () => {
      if (failed) return;
      failed = true;
      release();
    };
    const play = (restart: boolean) => {
      if (failed) return;
      const version = ++attempt;
      hide();
      if (restart) {
        video.pause();
        video.currentTime = 0;
      }
      void video.play().catch(() => { if (version === attempt) hide(); });
    };
    video.addEventListener("playing", present);
    video.addEventListener("error", onError);
    video.muted = true;
    video.src = src;
    replay.current = (hover) => { if (!hover || video.paused) play(true); };
    play(false);
    return () => {
      replay.current = null;
      video.removeEventListener("playing", present);
      video.removeEventListener("error", onError);
      if (!failed) release();
    };
  }, [src, replay]);

  return <video ref={ref} className="motion-jacket" muted playsInline preload="none" aria-hidden />;
}
