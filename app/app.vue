<script setup lang="ts">
import CookieBanner from "@/components/CookieBanner.vue";

useHead({
  htmlAttrs: { lang: "ru" },
});
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <CookieBanner />
</template>
