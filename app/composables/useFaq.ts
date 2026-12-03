import { computed, ref } from "vue";

import { localeRef } from "@/i18n";
import cmsApi from "@/composables/api_cms";
import { useCmsSnapshot, type SnapshotLoader } from "@/composables/useCmsSnapshot";
import { createCmsCache } from "@/utils/cms_cache";
import { pickTranslation } from "@/utils/cms_locale";
import type { FaqItem, FaqResponse } from "@/types/faq";

// Модульное состояние живёт до процесса сервера и работает как кэш CMS.
// In-flight промис разделяется между параллельными запросами, чтобы
// конкурентный рендер не получил пустые данные.
const rawItems = ref<FaqItem[]>([]);
const isLoading = ref(false);
const error = ref<string | null>(null);

let translationsSupported = true;
let inflight: Promise<void> | null = null;
const cache = createCmsCache();

function localize(item: FaqItem, locale: string): FaqItem {
  return {
    ...item,
    title: pickTranslation(item.translations, locale, "title") ?? item.title,
    answer:
      pickTranslation(item.translations, locale, "answer") ?? item.answer,
  };
}

async function doFetch(loadSnapshot: SnapshotLoader | null): Promise<void> {
  const loading = cache.startLoading();
  error.value = null;

  try {
    let response = translationsSupported
      ? await cmsApi.get<FaqResponse>("/items/faq?fields=*,translations.*")
      : null;

    if (response && response.status !== 200) {
      translationsSupported = false;
      response = null;
    }

    if (!response) {
      response = await cmsApi.get<FaqResponse>("/items/faq");
    }

    const items =
      response.status === 200 && response.data
        ? response.data.data
        : undefined;

    if (Array.isArray(items)) {
      rawItems.value = items;
    } else {
      error.value = "Failed to fetch FAQ data";
    }
  } catch (err) {
    error.value = "Error fetching FAQ data";
    console.error(err);
  } finally {
    isLoading.value = false;
  }

  if (loadSnapshot && rawItems.value.length === 0) {
    try {
      const items = (await loadSnapshot()).faq;
      if (Array.isArray(items) && items.length > 0) {
        rawItems.value = items as FaqItem[];
        error.value = null;
      }
    } catch {
      // Без снимка страница останется без FAQ, как раньше.
    }
  }

  // Отмечаем и при ошибке: устаревшие данные остаются, а CMS не дёргаем
  // на каждом запросе, пока она недоступна.
  cache.touch(loading);
}

export const useFaq = () => {
  const locale = localeRef();
  const loadSnapshot = useCmsSnapshot();

  const fetchFaq = (): Promise<void> => {
    // TTL действует только на сервере: клиентские данные приходят из payload.
    if (rawItems.value.length > 0 && (!import.meta.server || cache.isFresh())) {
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

  const faqItems = computed<FaqItem[]>(() =>
    rawItems.value.map((item) => localize(item, locale.value)),
  );

  return {
    faqItems,
    isLoading,
    error,
    fetchFaq,
  };
};

// Сериализация кэша через payload Nuxt: сервер отдаёт сырые данные в HTML,
// клиент гидратирует модульное состояние без повторного запроса к CMS.
export function getRawFaqItems(): FaqItem[] {
  return rawItems.value;
}

export function hydrateFaqItems(items: FaqItem[] | undefined | null): void {
  if (Array.isArray(items) && rawItems.value.length === 0 && items.length > 0) {
    rawItems.value = items;
  }
}
