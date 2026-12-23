import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

export type LoadStatus = "loading" | "ready" | "error";

/** Loads a screen's data whenever the screen comes into view, keeping what is already shown if a later load fails. */
export function useLoad<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [refreshing, setRefreshing] = useState(false);
  const run = useRef(0);
  const latest = useRef(fetcher);
  latest.current = fetcher;

  const load = useCallback(async () => {
    const id = ++run.current;
    try {
      const next = await latest.current();
      if (id !== run.current) return;
      setData(next);
      setStatus("ready");
    } catch {
      if (id === run.current) setStatus((now) => (now === "ready" ? now : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = useCallback(() => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  return { data, setData, status, load, refreshing, refresh };
}
