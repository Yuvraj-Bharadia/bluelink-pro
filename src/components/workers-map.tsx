import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, googleMapsKey } from "@/lib/google-maps";
import { MapPin, Loader2 } from "lucide-react";
import type { Point } from "@/lib/geo";

export type MapWorker = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm?: number | null;
  subtitle?: string | null;
};

type Props = {
  workers: MapWorker[];
  center?: Point | null;
  /** Called when a marker is clicked. */
  onSelect?: (id: string) => void;
  className?: string;
  zoom?: number;
  showRadius?: boolean;
};

export function WorkersMap({ workers, center, onSelect, className, zoom = 11, showRadius = false }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<Array<google.maps.Marker | google.maps.Circle>>([]);
  const infoRef = useRef<google.maps.InfoWindow | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!googleMapsKey()) {
      setStatus("error");
      setMessage("Maps are not configured yet.");
      return;
    }
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !ref.current) return;
        mapRef.current = new maps.Map(ref.current, {
          center: center ?? (workers[0] ? { lat: workers[0].lat, lng: workers[0].lng } : { lat: 25.2048, lng: 55.2708 }),
          zoom,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          clickableIcons: false,
        });
        infoRef.current = new maps.InfoWindow();
        setStatus("ready");
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(e.message);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const maps = typeof window !== "undefined" ? window.google?.maps : undefined;
    if (!map || !maps || status !== "ready") return;

    overlaysRef.current.forEach((o) => o.setMap(null));
    overlaysRef.current = [];

    const bounds = new maps.LatLngBounds();
    let hasPoint = false;

    if (center) {
      const you = new maps.Marker({
        map,
        position: center,
        title: "You",
        zIndex: 999,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#2563EB",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 3,
        },
      });
      overlaysRef.current.push(you);
      bounds.extend(center);
      hasPoint = true;
    }

    for (const w of workers) {
      const position = { lat: w.lat, lng: w.lng };
      const marker = new maps.Marker({ map, position, title: w.name });
      marker.addListener("click", () => {
        infoRef.current?.setContent(
          `<div style="font:600 13px system-ui;padding:2px 4px">${escapeHtml(w.name)}<div style="font-weight:400;color:#6b7280">${escapeHtml(w.subtitle ?? "")}</div></div>`,
        );
        infoRef.current?.open({ map, anchor: marker });
        onSelect?.(w.id);
      });
      overlaysRef.current.push(marker);
      bounds.extend(position);
      hasPoint = true;

      if (showRadius && w.radiusKm) {
        const circle = new maps.Circle({
          map,
          center: position,
          radius: w.radiusKm * 1000,
          strokeColor: "#2563EB",
          strokeOpacity: 0.5,
          strokeWeight: 1,
          fillColor: "#2563EB",
          fillOpacity: 0.08,
        });
        overlaysRef.current.push(circle);
        bounds.union(circle.getBounds()!);
      }
    }

    if (hasPoint) {
      if (workers.length + (center ? 1 : 0) === 1) {
        map.setCenter(bounds.getCenter());
        map.setZoom(zoom);
      } else {
        map.fitBounds(bounds, 48);
      }
    }
  }, [workers, center, status, showRadius, zoom, onSelect]);

  return (
    <div className={"relative overflow-hidden rounded-xl border bg-muted " + (className ?? "h-[420px] w-full")}>
      <div ref={ref} className="size-full" />
      {status !== "ready" && (
        <div className="absolute inset-0 grid place-items-center gap-2 bg-muted/80 text-center text-sm text-muted-foreground">
          <div className="flex flex-col items-center gap-2">
            {status === "loading" ? <Loader2 className="size-5 animate-spin" /> : <MapPin className="size-5" />}
            <span>{status === "loading" ? "Loading map…" : message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
