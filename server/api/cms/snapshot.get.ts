interface CmsSnapshot {
  faq?: unknown[];
  roadmap?: unknown[];
  links?: unknown[];
}

// Снимок делает scripts/snapshot-cms.mjs при сборке (postbuild).
export default defineEventHandler(async () => {
  const snapshot = await useStorage<CmsSnapshot>("cms").getItem(
    "cms-snapshot.json",
  );
  return snapshot ?? { faq: [], roadmap: [], links: [] };
});
