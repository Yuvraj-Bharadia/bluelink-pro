import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { suggestServices } from "./ai-search.functions";
import { AI_QUERY_MAX, type ServiceSuggestion } from "./ai-search";
import { matchServices } from "./service-match";

const WAIT_MS = 15_000;

/**
 * What the assistant makes of the words in `ask`. When it finds nothing or can't be
 * reached, everyday words are matched instead; `null` once settled means neither knew.
 */
export function useAskedServices(ask: string, wanted: boolean, slugs: string[] | undefined) {
  const suggest = useServerFn(suggestServices);
  const { data, isFetched } = useQuery({
    queryKey: ["asked-services", ask],
    enabled: wanted && ask.length >= 3,
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    queryFn: async (): Promise<ServiceSuggestion | null> => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const late = new Promise<null>((resolve) => {
          timer = setTimeout(() => resolve(null), WAIT_MS);
        });
        const answer = await Promise.race([
          suggest({ data: { query: ask.slice(0, AI_QUERY_MAX) } }),
          late,
        ]);
        return answer?.suggestion ?? null;
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    },
  });

  const suggestion = useMemo(() => {
    if (!slugs || (!isFetched && ask.length >= 3)) return null;
    return data && data.categories.length > 0 ? data : matchServices(ask, slugs);
  }, [ask, data, isFetched, slugs]);

  return { suggestion, settled: !!slugs && (isFetched || ask.length < 3) };
}
