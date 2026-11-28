<script setup lang="ts">
defineProps<{
  title: string;
  text: string;
  action: string;
}>();
</script>
<template>
  <section class="pb-16 sm:pb-24">
    <div class="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="rounded-[26px] bg-electric-blue p-8 text-cotton sm:p-10">
        <h2 class="text-2xl font-bold sm:text-3xl">
          {{ title }}
        </h2>
        <p class="mt-3 max-w-2xl leading-7 text-cotton/80">
          {{ text }}
        </p>
        <a
          href="/#lead-form"
          class="mt-8 inline-flex items-center justify-center rounded-full bg-cotton px-7 py-3 text-lg font-semibold text-electric-blue transition hover:-translate-y-0.5"
        >
          {{ action }}
        </a>
      </div>
    </div>
  </section>
</template>
