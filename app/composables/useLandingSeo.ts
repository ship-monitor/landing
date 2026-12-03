import { computed } from "vue";

import { useFaq } from "@/composables/useFaq";
import headerLogo from "@/assets/logo-horizontal.webp";

const SITE_URL = "https://coldstat.ru";

const SEO = {
  title: "Система контроля температуры холодильного оборудования — КолдСтат",
  description:
    "Автоматический контроль температуры в холодильных камерах, на складах, в аптеках и магазинах: датчики КолдСтат ведут журнал ХАССП и отправляют SMS и push при отклонении.",
  ogDescription:
    "Датчики температуры и хаб КолдСтат: автоматический контроль 24/7, история показаний и уведомления при выходе за заданные границы — на сайте, push или SMS.",
  siteName: "КолдСтат",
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

const buildSiteJsonLd = (siteName: string) => ({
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
      inLanguage: "ru",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
});

const jsonLdScript = (data: unknown): JsonLdScript => ({
  type: "application/ld+json",
  innerHTML: escapeJsonLd(JSON.stringify(data)),
});

export function useLandingSeo(): void {
  const { faqItems } = useFaq();
  const canonical = `${SITE_URL}/`;

  useSeoMeta({
    title: SEO.title,
    description: SEO.description,
    ogType: "website",
    ogSiteName: SEO.siteName,
    ogTitle: SEO.siteName,
    ogDescription: SEO.ogDescription,
    ogUrl: canonical,
    ogImage: `${SITE_URL}/og-cover.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: "КолдСтат",
    ogLocale: "ru_RU",
    twitterCard: "summary",
  });

  const siteJsonLd = computed(() => buildSiteJsonLd(SEO.siteName));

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
    ogSiteName: "КолдСтат",
    ogTitle: page.title,
    ogDescription: page.ogDescription,
    ogUrl: url,
    ogImage: `${SITE_URL}/og-cover.png`,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: "КолдСтат",
    ogLocale: "ru_RU",
    articlePublishedTime: page.article ? page.publishedAt : undefined,
    articleModifiedTime: page.article ? page.modifiedAt : undefined,
    twitterCard: "summary",
  });

  const scripts: JsonLdScript[] = [jsonLdScript(buildSiteJsonLd("КолдСтат"))];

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
