import { useRequestFetch } from "#app";

import type { CmsSnapshot } from "@/types/cms";

export type SnapshotLoader = () => Promise<CmsSnapshot>;

// Снимок контента CMS делает scripts/snapshot-cms.mjs при сборке, отдаёт его
// server/api/cms/snapshot.get.ts. useRequestFetch можно вызывать только
// синхронно в setup, поэтому загрузчик создаётся здесь и передаётся в doFetch.
export function useCmsSnapshot(): SnapshotLoader | null {
  if (!import.meta.server) return null;

  const requestFetch = useRequestFetch();
  return () => requestFetch<CmsSnapshot>("/api/cms/snapshot");
}
