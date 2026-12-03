# coldstat-landing

Публичный лендинг «КолдСтат» (ship-monitor.ru) на **Nuxt 4 + SSR**.

Отдельном проектом живёт кабинет пользователя (CSR SPA, репозиторий `coldstat-frontend`); ссылка на него — из этого README и `app/constants/` при необходимости.

## Что внутри

- Страница `/` (ru) — контент в `app/components/LandingPage.vue`; старые адреса `/en` и `/en/**` отдают 301-редирект на `/` (routeRules в `nuxt.config.ts`).
- Контентные страницы (только ru): `/zhurnal-temperatury-holodilnogo-oborudovaniya`, `/kontrol-temperatury-dlya-obshchepita`, `/kontrol-temperatury-sklada`. Новые страницы добавляйте в белый список `public/robots.txt` и в `public/sitemap.xml`.
- SEO (title/description, canonical, hreflang, OG, JSON-LD Organization/WebSite/FAQPage) — `app/composables/useLandingSeo.ts`.
- FAQ и roadmap тянутся из Directus CMS **на сервере** через `useAsyncData` в страницах; модульное состояние композаблов работает как серверный кэш процесса со сроком жизни `CMS_CACHE_TTL_MS` (`app/utils/cms_cache.ts`, 60 секунд): первый запрос после истечения срока ждёт обновления из CMS, так что правки из админки попадают на сайт без перезапуска; сразу — по вебхуку (см. «Сброс кэша CMS»). Ссылки на соцсети в футере — из коллекции `links` (поля `url`, `image` — файл из Directus, `display_name` для alt, необязательный `sort` для порядка); иконка выводится тегом `img` по адресу `assets/<file_id>`.
- vue-i18n инстанс создаётся на каждый запрос (`app/plugins/i18n.ts`); локаль одна — ru.
- Форма заявки пишет лиды в Directus (`app/composables/useLeads.ts`).
- Yandex.Metrika: инлайн-инициализация в `nuxt.config.ts` (`app.head`), хиты клиентской навигации — `app/plugins/metrika.client.ts`.

## Commands

```bash
npm run dev        # Nuxt dev server (http://localhost:3000)
npm run build      # nuxt build — SSR-бандл в .output/
npm run preview    # запуск собранного SSR-сервера
npm run typecheck  # nuxt typecheck
npm run lint       # eslint
```

## Env

- `VITE_CMS_URL` — опционален; по умолчанию `https://cms.coldstat.ru`.
- `NUXT_CMS_REVALIDATE_SECRET` — секрет вебхука сброса кэша CMS (см. ниже). Пустой — адрес `/api/cms/revalidate` выключен, остаётся только TTL.

## Сброс кэша CMS

Кэш контента живёт `CMS_CACHE_TTL_MS` (`app/utils/cms_cache.ts`, 60 секунд) и дополнительно сбрасывается вебхуком из Directus, тогда правки видны сразу. TTL остаётся страховкой: если вебхук не дойдёт, правка появится в течение минуты.

Directus (поток «Сброс кэша сайта») → `POST https://coldstat.ru/api/cms/revalidate` с заголовком `Authorization: Bearer <секрет>` → `server/api/cms/revalidate.post.ts` сбрасывает кэш → первый следующий запрос читает CMS заново.

- Секрет на сайте: на сервере `CMS_REVALIDATE_SECRET` в `.env` рядом с `docker-compose.yml` (в контейнер попадает как `NUXT_CMS_REVALIDATE_SECRET`), локально — `NUXT_CMS_REVALIDATE_SECRET` в `.env` проекта.
- Секрет в Directus: заголовок операции потока (Settings → Flows). Утечка секрета даёт лишь лишние обращения к CMS, поэтому его можно менять в любой момент — в обоих местах.
- Поток: Event Hook, Action (Non-Blocking) — сохранение в админке не ждёт вебхук. События `items.create`, `items.update`, `items.delete`; коллекции `links`, `faq`, `roadmap_items`, `roadmap_items_translations`. Новая коллекция на сайте — добавьте её в поток.
- Проверка: `docker compose logs site` показывает `[cms-revalidate] CMS cache invalidated (3)`; неверный секрет — `rejected: missing or invalid secret`.

## Docker

```bash
docker build -t coldstat-landing --build-arg VITE_CMS_URL=https://cms.coldstat.ru .
docker run -p 3000:3000 coldstat-landing
```

Продакшен-рантайм — Node: `node .output/server/index.mjs`, порт 3000 (задаётся `NITRO_PORT`). Реверс-прокси на сервере должен проксировать `coldstat.ru` на этот порт.

## Деплой

Стек на сервере описан в `docker-compose.yml`: `site`, `directus`, `database`, `cache`.

Выкатка автоматическая (`.github/workflows/deploy.yml`): push в `main` запускает `npm run lint`, `npm run typecheck` и `npm run build` на GitHub, затем по SSH с ограниченным ключом выполняется `/usr/local/bin/landing-deploy` на сервере: `git pull --ff-only`, сборка образа и замена **только** `site`. Если коммит уже развёрнут, контейнер не пересоздаётся. Для PR в `main` выполняются только проверки, выкатки нет.

Ключ и отпечаток хоста лежат в секретах репозитория: `DEPLOY_SSH_KEY` и `SSH_KNOWN_HOSTS`. На сервере ключ прописан в `/root/.ssh/authorized_keys` с принудительной командой, поэтому оболочку по нему получить нельзя.

Отслеживаемые файлы на сервере нельзя править руками: выкатка делает `git pull --ff-only` и падает, если файл (например, `docker-compose.yml`) изменён. Серверные отличия задавайте в `.env` рядом с `docker-compose.yml`: путь к файлам CMS — `DIRECTUS_UPLOADS_DIR` (на сервере `./directus/uploads`), секрет вебхука — `CMS_REVALIDATE_SECRET`.

Для выкатки не используйте `docker compose down`: он останавливает Directus и базу, и лендинг остаётся без FAQ и формы заявки. Изменения в инфраструктурных сервисах (`directus`, `database`, `cache`) применяются вручную на сервере командой `docker compose up -d`, без `down`.
