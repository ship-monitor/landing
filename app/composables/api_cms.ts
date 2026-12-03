import axios from "axios";

const DEFAULT_CMS_URL = "https://cms.coldstat.ru";

const CMS_URL = import.meta.env.VITE_CMS_URL || DEFAULT_CMS_URL;

const cmsApi = axios.create({
  baseURL: CMS_URL,
  timeout: 10000,
});

export const cmsAssetUrl = (fileId: string): string =>
  `${CMS_URL}/assets/${fileId}`;

export default cmsApi;
