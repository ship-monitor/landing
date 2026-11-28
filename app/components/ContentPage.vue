<script setup lang="ts">
defineProps<{
  label: string;
  title: string;
  lead: string;
}>();
</script>
<template>
  <section class="py-16 sm:py-24">
    <div class="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-3xl">
        <p class="mb-3 text-sm font-bold uppercase tracking-[0.08em] text-electric-blue">
          {{ label }}
        </p>
        <h1 class="text-4xl font-bold leading-tight tracking-[-0.045em] sm:text-5xl lg:text-6xl">
          {{ title }}
        </h1>
        <p class="mt-6 text-lg leading-8 text-moonless-night/70">
          {{ lead }}
        </p>
      </div>
      <div class="article-body mt-12 max-w-3xl">
        <slot />
      </div>
    </div>
  </section>
</template>
