"use client";

import { useEffect, useRef, useState } from "react";

type JacHeroVideoProps = {
  src: string;
  poster: string;
  title: string;
};

export function JacHeroVideo({ src, poster, title }: JacHeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      const reduced = mq.matches;
      setReduceMotion(reduced);
      const el = videoRef.current;
      if (!el) return;
      if (reduced) {
        el.pause();
      } else {
        void el.play().catch(() => {
          /* autoplay bloqueado: permanece el poster */
        });
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return (
    <div className="jac-video-frame">
      {reduceMotion ? (
        // eslint-disable-next-line @next/next/no-img-element -- poster a tamaño de recuadro, sin optimización de Next
        <img src={poster} alt={title} className="h-full w-full object-cover" />
      ) : (
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          controls={false}
          disablePictureInPicture
          aria-label={title}
        />
      )}
    </div>
  );
}
