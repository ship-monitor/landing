// Nuxt схлопывает два <meta> с одинаковым name до одного. Поэтому метатег
// старого домена (ship-monitor.ru) живёт в отдельном ключе и добавляется
// только в SSR-HTML: проверяющему роботу Яндекса достаточно серверной выдачи.
export default defineNuxtPlugin(() => {
  useHead({
    meta: [
      {
        name: "yandex-verification",
        content: "4bde25607dc35e04",
        key: "yandex-ship-monitor",
      },
    ],
  });
});
