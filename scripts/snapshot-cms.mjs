import { writeFile } from "node:fs/promises";
import path from "node:path";

// Снимок контента CMS сохраняется в сборку: если при рендере CMS недоступна,
// страница отдаёт FAQ и дорожную карту из снимка, а не пустыми.
const CMS_URL = process.env.VITE_CMS_URL || "https://cms.coldstat.ru";
const OUTPUT = path.join(
  process.cwd(),
  ".output",
  "server",
  "cms-snapshot.json",
);

const collections = {
  faq: "/items/faq?fields=*,translations.*",
  roadmap: "/items/roadmap_items?fields=*,translations.*",
  links: "/items/links?fields=id,url,display_name,sort,image.id",
};

const snapshot = {};

for (const [key, endpoint] of Object.entries(collections)) {
  try {
    const response = await fetch(CMS_URL + endpoint, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const body = await response.json();
    if (!Array.isArray(body?.data)) {
      throw new Error("unexpected response format");
    }
    snapshot[key] = body.data;
  } catch (error) {
    console.warn(`[snapshot-cms] ${key}: skipped (${error.message})`);
  }
}

const keys = Object.keys(snapshot);
if (keys.length === 0) {
  console.warn("[snapshot-cms] nothing saved");
} else {
  await writeFile(OUTPUT, JSON.stringify(snapshot));
  console.log(
    `[snapshot-cms] saved: ${keys
      .map((key) => `${key}=${snapshot[key].length}`)
      .join(", ")}`,
  );
}
