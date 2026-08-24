/* Lazy loader for the Google Maps JavaScript API (browser key, referrer restricted). */

declare global {
  interface Window {
    google?: typeof google;
    __blueLinkMapsInit?: () => void;
  }
}

let loaderPromise: Promise<typeof google.maps> | null = null;

export function googleMapsKey(): string | undefined {
  return import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY as string | undefined;
}

export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === "undefined") return Promise.reject(new Error("Maps unavailable on the server"));
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (loaderPromise) return loaderPromise;

  const key = googleMapsKey();
  if (!key) return Promise.reject(new Error("Google Maps is not configured"));
  const channel = (import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID as string | undefined) ?? "";

  loaderPromise = new Promise((resolve, reject) => {
    window.__blueLinkMapsInit = () => {
      if (window.google?.maps) resolve(window.google.maps);
      else reject(new Error("Google Maps failed to initialise"));
    };
    const script = document.createElement("script");
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}` +
      `&loading=async&callback=__blueLinkMapsInit` +
      (channel ? `&channel=${encodeURIComponent(channel)}` : "");
    script.async = true;
    script.onerror = () => reject(new Error("Could not load Google Maps"));
    document.head.appendChild(script);
  });

  return loaderPromise;
}
