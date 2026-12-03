<script setup lang="ts">
import { computed } from "vue";

import { cmsAssetUrl } from "@/composables/api_cms";
import type { LinkItem } from "@/types/links";

interface FooterSocialLink {
  link: LinkItem;
  imageUrl: string;
  label: string;
}

const props = defineProps<{
  links: LinkItem[];
}>();

const imageFileId = (link: LinkItem): string | null => {
  if (!link.image) return null;
  if (typeof link.image === "string") return link.image;
  return link.image.id ?? null;
};

const hostname = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const footerLinks = computed<FooterSocialLink[]>(() =>
  props.links
    .filter((link) => link.url && imageFileId(link))
    .map((link) => ({
      link,
      imageUrl: cmsAssetUrl(imageFileId(link) as string),
      label: link.display_name?.trim() || hostname(link.url),
    })),
);
</script>

<template>
  <nav
    v-if="footerLinks.length > 0"
    class="flex items-center gap-1 mt-4"
    :aria-label="$t('layout.social')"
  >
    <a
      v-for="{ link, imageUrl, label } in footerLinks"
      :key="link.id"
      :href="link.url"
      target="_blank"
      rel="noopener noreferrer"
      class="flex h-10 w-10 items-center justify-center rounded-full border border-cotton/20 text-cotton/60 transition-colors hover:border-electric-blue hover:text-electric-blue"
      :aria-label="label"
      :title="label"
    >
      <img
        :src="imageUrl"
        :alt="label"
        class="h-full w-full rounded-4xl object-contain"
        loading="lazy"
      >
    </a>
  </nav>
</template>
