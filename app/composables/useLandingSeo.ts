import { computed } from "vue";

import { useFaq } from "@/composables/useFaq";
import type { AppLocale } from "@/i18n";
import headerLogo from "@/assets/logo-horizontal.webp";

const SITE_URL = "https://coldstat.ru";

const SEO: Record<
  AppLocale,
  {
    title: string;
    description: string;
    ogDescription: string;
    siteName: string;
    ogLocale: string;
  }
> = {
  ru: {
    title: "Система контроля температуры холодильного оборудования — ColdStat",
    description:
      "Автоматический контроль температуры в холодильных камерах, на складах, в аптеках и магазинах: датчики ColdStat ведут журнал ХАССП и отправляют SMS и push при отклонении.",
    ogDescription:
      "Датчики температуры и хаб ColdStat: автоматический контроль 24/7, история показаний и уведомления при выходе за заданные границы — на сайте, push или SMS.",
    siteName: "ColdStat",
    ogLocale: "ru_RU",
  },
  en: {
    title: "Refrigeration Temperature Control System — ColdStat",
    description:
      "Automated temperature control in cold rooms, warehouses, pharmacies and stores: ColdStat sensors keep a HACCP log and send SMS and push alerts on deviation.",
    ogDescription:
      "Temperature sensors and a hub: 24/7 automated control, reading history and alerts when values leave configured limits — web, push or SMS.",
    siteName: "ColdStat",
    ogLocale: "en_US",
  },
};

export interface ContentPageSeo {
  path: string;
  title: string;
  description: string;
  ogDescription: string;
  publishedAt: string;
  modifiedAt: string;
  article?: boolean;
  faq?: Array<{ question: string; answer: string }>;
}

type JsonLdScript = {
  type: "application/ld+json";
  innerHTML: string;
};

const escapeJsonLd = (value: string): string => value.replace(/</g, "\\u003c");

const buildSiteJsonLd = (siteName: string, locale: AppLocale) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: siteName,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.webp`,
      email: "coldstat.support@gmail.com",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: siteName,
      inLanguage: locale,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
});

const jsonLdScript = (data: unknown): JsonLdScript => ({
  type: "application/ld+json",
  innerHTML: escapeJsonLd(JSON.stringify(data)),
});

export function useLandingSeo(locale: AppLocale): void {
  const { faqItems } = useFaq();
  const seo = SEO[locale];
  const canonical = locale === "en" ? `${SITE_URL}/en/` : `${SITE_URL}/`;

  useSeoMeta({
    title: seo.title,
    description: seo.description,
    ogType: "website",
    ogSiteName: seo.siteName,
    ogTitle: seo.siteName,
    ogDescription: seo.ogDescription,
    ogUrl: canonical,
    ogImage: `${SITE_URL}/og-cover.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: "ColdStat",
    ogLocale: seo.ogLocale,
    ogLocaleAlternate: locale === "en" ? "ru_RU" : "en_US",
    twitterCard: "summary",
  });

  const siteJsonLd = computed(() => buildSiteJsonLd(seo.siteName, locale));

  const faqJsonLd = computed(() => {
    const items = faqItems.value;
    if (items.length === 0) return null;

    return {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map((item) => ({
        "@type": "Question",
        name: item.title,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    };
  });

  const jsonLdScripts = computed<JsonLdScript[]>(() => {
    const scripts: JsonLdScript[] = [jsonLdScript(siteJsonLd.value)];

    if (faqJsonLd.value) {
      scripts.push(jsonLdScript(faqJsonLd.value));
    }

    return scripts;
  });

  useHead({
    link: [
      { rel: "canonical", href: canonical },
      { rel: "alternate", hreflang: "ru", href: `${SITE_URL}/` },
      { rel: "alternate", hreflang: "en", href: `${SITE_URL}/en/` },
      { rel: "alternate", hreflang: "x-default", href: `${SITE_URL}/` },
      { rel: "preload", as: "image", href: headerLogo },
    ],
    script: jsonLdScripts,
  });
}

export function useContentPageSeo(page: ContentPageSeo): void {
  const url = `${SITE_URL}${page.path}`;

  useSeoMeta({
    title: page.title,
    description: page.description,
    ogType: page.article ? "article" : "website",
    ogSiteName: "ColdStat",
    ogTitle: page.title,
    ogDescription: page.ogDescription,
    ogUrl: url,
    ogImage: `${SITE_URL}/og-cover.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: "ColdStat",
    ogLocale: "ru_RU",
    articlePublishedTime: page.article ? page.publishedAt : undefined,
    articleModifiedTime: page.article ? page.modifiedAt : undefined,
    twitterCard: "summary",
  });

  const scripts: JsonLdScript[] = [jsonLdScript(buildSiteJsonLd("ColdStat", "ru"))];

  if (page.article) {
    scripts.push(
      jsonLdScript({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: page.title,
        description: page.description,
        inLanguage: "ru",
        datePublished: page.publishedAt,
        dateModified: page.modifiedAt,
        mainEntityOfPage: url,
        author: { "@type": "Organization", "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
      }),
    );
  }

  if (page.faq && page.faq.length > 0) {
    scripts.push(
      jsonLdScript({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: page.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        })),
      }),
    );
  }

  useHead({
    link: [
      { rel: "canonical", href: url },
      { rel: "preload", as: "image", href: headerLogo },
    ],
    script: scripts,
  });
}
