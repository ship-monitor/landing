// Время жизни кэша CMS в процессе сервера. После него первый запрос ждёт
// обновления из CMS, так что правки из админки попадают на сайт без перезапуска.
// Сброс по вебхуку (server/api/cms/revalidate.post.ts) не ждёт TTL; сам TTL
// остаётся страховкой, если вебхук не дойдёт.
export const CMS_CACHE_TTL_MS = 60_000;

export interface CmsCache {
  isFresh(): boolean;
  // Номер поколения на начало загрузки; передаётся в touch().
  startLoading(): number;
  // Отмечает данные свежими, если за время загрузки не было сброса: иначе кэш
  // запомнил бы старые данные, загруженные до правки в админке.
  touch(startedWith: number): void;
  invalidate(): void;
}

// Реестр нужен маршруту server/api/, чтобы сбрасывать кэши композаблов.
// Хранится в globalThis: маршрут и композаблы попадают в разные бандлы и
// получают разные экземпляры этого модуля, а globalThis у процесса один.
const REGISTRY = Symbol.for("coldstat.cms.cache-registry");

type Registry = Set<CmsCache>;

function getRegistry(): Registry {
  const root = globalThis as unknown as Record<symbol, Registry | undefined>;
  return (root[REGISTRY] ??= new Set());
}

// Отметка времени последнего обращения к CMS для одной коллекции.
export function createCmsCache(): CmsCache {
  let updatedAt = 0;
  let generation = 0;

  const cache: CmsCache = {
    isFresh: () => updatedAt > 0 && Date.now() - updatedAt < CMS_CACHE_TTL_MS,
    startLoading: () => generation,
    touch: (startedWith) => {
      if (startedWith === generation) updatedAt = Date.now();
    },
    invalidate: () => {
      updatedAt = 0;
      generation += 1;
    },
  };

  getRegistry().add(cache);
  return cache;
}

export function invalidateCmsCaches(): number {
  const registry = getRegistry();
  for (const cache of registry) cache.invalidate();
  return registry.size;
}
