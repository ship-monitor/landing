import { computed, ref } from "vue";

import cmsApi, { describeAxiosError } from "@/composables/api_cms";
import { useCmsSnapshot, type SnapshotLoader } from "@/composables/useCmsSnapshot";
import { createCmsCache } from "@/utils/cms_cache";
import type { LinkItem, LinkItemsResponse } from "@/types/links";

// Модульное состояние живёт до процесса сервера и работает как кэш CMS.
// In-flight промис разделяется между параллельными запросами, чтобы
// конкурентный рендер не получил пустые данные.
const rawItems = ref<LinkItem[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

let inflight: Promise<void> | null = null;
const cache = createCmsCache();

// Явный список полей Directus отклоняет целиком (403), если хоть одного поля
// нет в коллекции или в правах политики Public. fields=* отдаёт только
// существующие разрешённые поля: sort необязателен, image приходит строкой id.
const ENDPOINT = "/items/links?fields=*";

const sortItems = (items: LinkItem[]): LinkItem[] =>
  items.sort((a, b) => (a.sort ?? a.id) - (b.sort ?? b.id));

async function doFetch(loadSnapshot: SnapshotLoader | null): Promise<void> {
  const loading = cache.startLoading();
  error.value = null;

  try {
    const response = await cmsApi.get<LinkItemsResponse>(ENDPOINT);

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
    console.error(`[cms] links: ${describeAxiosError(err)}`);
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

  // Отмечаем и при ошибке: устаревшие данные остаются, а если их нет — не ждём
  // ответа CMS на каждом запросе, пока она недоступна.
  cache.touch(loading);
}

export const useLinks = () => {
  const loadSnapshot = useCmsSnapshot();

  const fetchLinks = (): Promise<void> => {
    // На сервере после любой попытки, в том числе неудачной, не ходим в CMS до
    // истечения TTL. На клиенте данные приходят из payload и не перезагружаются.
    if (import.meta.server ? cache.isFresh() : rawItems.value.length > 0) {
      return Promise.resolve();
    }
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
