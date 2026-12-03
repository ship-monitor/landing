import { computed, ref } from "vue";

import { localeRef } from "@/i18n";
import cmsApi, { describeAxiosError } from "@/composables/api_cms";
import { useCmsSnapshot, type SnapshotLoader } from "@/composables/useCmsSnapshot";
import { createCmsCache } from "@/utils/cms_cache";
import { pickTranslation } from "@/utils/cms_locale";
import type { RoadmapItem, RoadmapResponse } from "@/types/roadmap";

// Модульное состояние живёт до процесса сервера и работает как кэш CMS.
// In-flight промис разделяется между параллельными запросами, чтобы
// конкурентный рендер не получил пустые данные.
const rawItems = ref<RoadmapItem[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

let translationsSupported = true;
let inflight: Promise<void> | null = null;
const cache = createCmsCache();

const sortItems = (items: RoadmapItem[]): RoadmapItem[] =>
  items.sort((a, b) => {
    const dateA = new Date(a.stage_date).getTime();
    const dateB = new Date(b.stage_date).getTime();
    return dateA - dateB;
  });

function localize(item: RoadmapItem, locale: string): RoadmapItem {
  return {
    ...item,
    stage_name:
      pickTranslation(item.translations, locale, "stage_name") ??
      item.stage_name,
    stage_description:
      pickTranslation(item.translations, locale, "stage_description") ??
      item.stage_description,
  };
}

async function doFetch(loadSnapshot: SnapshotLoader | null): Promise<void> {
  const loading = cache.startLoading();
  error.value = null;

  try {
    let response = translationsSupported
      ? await cmsApi.get<RoadmapResponse>(
          "/items/roadmap_items?fields=*,translations.*",
        )
      : null;

    if (response && response.status !== 200) {
      translationsSupported = false;
      response = null;
    }

    if (!response) {
      response = await cmsApi.get<RoadmapResponse>("/items/roadmap_items");
    }

    const items =
      response.status === 200 && response.data
        ? response.data.data
        : undefined;

    if (Array.isArray(items)) {
      rawItems.value = sortItems(items);
    } else {
      error.value = "Failed to fetch roadmap data";
    }
  } catch (err) {
    error.value = "Error fetching roadmap data";
    console.error(`[cms] roadmap: ${describeAxiosError(err)}`);
  } finally {
    isLoading.value = false;
  }

  if (loadSnapshot && rawItems.value.length === 0) {
    try {
      const items = (await loadSnapshot()).roadmap;
      if (Array.isArray(items) && items.length > 0) {
        rawItems.value = sortItems(items as RoadmapItem[]);
        error.value = null;
      }
    } catch {
      // Без снимка страница останется без дорожной карты, как раньше.
    }
  }

  // Отмечаем и при ошибке: устаревшие данные остаются, а если их нет — не ждём
  // ответа CMS на каждом запросе, пока она недоступна.
  cache.touch(loading);
}

export const useRoadmap = () => {
  const locale = localeRef();
  const loadSnapshot = useCmsSnapshot();

  const fetchRoadmap = (): Promise<void> => {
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

  const roadmapItems = computed<RoadmapItem[]>(() =>
    rawItems.value.map((item) => localize(item, locale.value)),
  );

  return {
    roadmapItems,
    isLoading,
    error,
    fetchRoadmap,
  };
};

// Сериализация кэша через payload Nuxt: сервер отдаёт сырые данные в HTML,
// клиент гидратирует модульное состояние без повторного запроса к CMS.
export function getRawRoadmapItems(): RoadmapItem[] {
  return rawItems.value;
}

export function hydrateRoadmapItems(
  items: RoadmapItem[] | undefined | null,
): void {
  if (Array.isArray(items) && rawItems.value.length === 0 && items.length > 0) {
    rawItems.value = items;
  }
}
