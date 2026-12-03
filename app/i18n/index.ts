import { createI18n } from "vue-i18n";
import type { Ref } from "vue";
import { useNuxtApp } from "#imports";

import { messages } from "./messages";

export type AppLocale = "ru";

// Инстанс создаётся на каждый запрос (плагином): глобальный синглтон vue-i18n
// на сервере «протекал» бы между параллельными запросами с разными локалями.
export const createAppI18n = () =>
  createI18n({
    legacy: false,
    globalInjection: true,
    locale: "ru",
    fallbackLocale: "ru",
    messages,
  });

export type AppI18n = ReturnType<typeof createAppI18n>;

// Вызывается один раз в setup-контексте: возвращает реактивный ref локали
// текущего i18n-инстанса. Чтение ref в computed-геттерах безопасно и вне
// контекста Nuxt (unhead резолвит head после завершения рендера).
export function localeRef(): Ref<AppLocale> {
  return useNuxtApp().$i18n.global.locale as Ref<AppLocale>;
}
