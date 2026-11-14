import { useEffect, useState } from "react";
import fallbackPortrait from "@/assets/hero-portrait-fallback.jpg";

export function HeroPortrait({ src, fallback, name, className, loading }: {
  src: string;
  fallback?: string;
  name: string;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const source = [src, fallback, fallbackPortrait].find(candidate => candidate && !failedSources.includes(candidate)) || fallbackPortrait;
  const isVideo = /\.(mp4|mov|webm)(\?|$)/i.test(source);
  const fail = () => setFailedSources(previous => previous.includes(source) ? previous : [...previous, source]);

  useEffect(() => {
    if (loadedSource === source || source === fallbackPortrait) return;
    const timeout = window.setTimeout(() => setFailedSources(previous => previous.includes(source) ? previous : [...previous, source]), 8000);
    return () => window.clearTimeout(timeout);
  }, [source, loadedSource]);

  if (isVideo) {
    return <video key={source} src={source} aria-label={name} autoPlay muted loop playsInline
      preload="auto" className={className} onLoadedData={() => setLoadedSource(source)} onError={fail} />;
  }
  return <img src={source} alt={name} loading={loading} className={className}
    onLoad={() => setLoadedSource(source)} onError={fail} />;
}