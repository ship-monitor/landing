import { invalidateCmsCaches } from "@/utils/cms_cache";

// Сравнение за постоянное время: по времени ответа нельзя узнать,
// на каком символе секрет разошёлся.
const secretsMatch = (a: string, b: string): boolean => {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
};

// Сброс кэша CMS по вебхуку из Directus (Flow на items.create/update/delete).
// Секрет — NUXT_CMS_REVALIDATE_SECRET; пока он не задан, адрес выключен.
// Утечка секрета даёт только лишние обращения к CMS, не данные и не доступ.
export default defineEventHandler((event) => {
  const secret = useRuntimeConfig(event).cmsRevalidateSecret;

  if (!secret) {
    throw createError({ statusCode: 404, statusMessage: "Not Found" });
  }

  const header = getHeader(event, "authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";

  if (!token || !secretsMatch(token, secret)) {
    console.warn("[cms-revalidate] rejected: missing or invalid secret");
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const count = invalidateCmsCaches();
  console.info(`[cms-revalidate] CMS cache invalidated (${count})`);
  return { ok: true };
});
