import axios from "axios";

const DEFAULT_CMS_URL = "https://cms.coldstat.ru";

const CMS_URL = import.meta.env.VITE_CMS_URL || DEFAULT_CMS_URL;

const cmsApi = axios.create({
  baseURL: CMS_URL,
  timeout: 10000,
});

export const cmsAssetUrl = (fileId: string): string =>
  `${CMS_URL}/assets/${fileId}`;

// Короткое описание ошибки axios для лога: статус, адрес и причина от Directus.
// Сам объект не логируем: вместе с запросом и сокетами это сотни строк.
export const describeAxiosError = (err: unknown): string => {
  if (!axios.isAxiosError(err)) {
    return err instanceof Error ? err.message : String(err);
  }

  const data = err.response?.data as
    | { errors?: { message?: string }[] }
    | undefined;
  const reason = data?.errors?.[0]?.message;

  return [
    `${err.message}${err.response ? ` (HTTP ${err.response.status})` : ""}`,
    `[${(err.config?.method ?? "?").toUpperCase()} ${err.config?.baseURL ?? ""}${err.config?.url ?? ""}]`,
    reason,
  ]
    .filter(Boolean)
    .join(" ");
};

export default cmsApi;
