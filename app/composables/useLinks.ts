import { computed, ref } from "vue";

import cmsApi from "@/composables/api_cms";
import { useCmsSnapshot, type SnapshotLoader } from "@/composables/useCmsSnapshot";
import type { LinkItem, LinkItemsResponse } from "@/types/links";

// Модульное состояние живёт до процесса сервера и работает как кэш CMS.
// In-flight промис разделяется между параллельными запросами, чтобы
// конкурентный рендер не получил пустые данные.
const rawItems = ref<LinkItem[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

let inflight: Promise<void> | null = null;

const FIELDS = "id,url,display_name,sort,image.id";

const sortItems = (items: LinkItem[]): LinkItem[] =>
  items.sort((a, b) => (a.sort ?? a.id) - (b.sort ?? b.id));

async function doFetch(loadSnapshot: SnapshotLoader | null): Promise<void> {
  error.value = null;

  try {
    const response = await cmsApi.get<LinkItemsResponse>(
      `/items/links?fields=${FIELDS}`,
    );

    const items =
      response.status === 200 && response.data
        ? response.data.data
        : undefined;

    if (Array.isArray(items)) {
      rawItems.value = sortItems(items);
    } else {
      error.value = "Failed to fetch links";
    }
  } catch (err) {
    error.value = "Error fetching links";
    console.error(err);
  } finally {
    isLoading.value = false;
  }

  if (loadSnapshot && rawItems.value.length === 0) {
    try {
      const items = (await loadSnapshot()).links;
      if (Array.isArray(items) && items.length > 0) {
        rawItems.value = sortItems(items as LinkItem[]);
        error.value = null;
      }
    } catch {
      // Без снимка футер останется без соцсетей, как раньше.
    }
  }
}

export const useLinks = () => {
  const loadSnapshot = useCmsSnapshot();

  const fetchLinks = (): Promise<void> => {
    if (rawItems.value.length > 0) return Promise.resolve();
    if (!inflight) {
      isLoading.value = true;
      inflight = doFetch(loadSnapshot).finally(() => {
        inflight = null;
      });
    }
    return inflight;
  };

  const linkItems = computed<LinkItem[]>(() => rawItems.value);

  return {
    linkItems,
    isLoading,
    error,
    fetchLinks,
  };
};

// Сериализация кэша через payload Nuxt: сервер отдаёт сырые данные в HTML,
// клиент гидратирует модульное состояние без повторного запроса к CMS.
export function getRawLinkItems(): LinkItem[] {
  return rawItems.value;
}

export function hydrateLinkItems(
  items: LinkItem[] | undefined | null,
): void {
  if (Array.isArray(items) && rawItems.value.length === 0 && items.length > 0) {
    rawItems.value = items;
  }
}
