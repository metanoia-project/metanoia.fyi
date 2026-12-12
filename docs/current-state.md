# Текущее состояние кода (12.12.2026)

Снимок того, что уже есть, чтобы опираться на это при переписывании. Ветка `cursor/sepolia-wallet-nft-display`, коммит `b40db1b`.

## Стек

- Фронтенд: React 19 + Vite 6 + react-router 7.
- Кошелёк: Web3Auth Modal + wagmi; сеть Base mainnet (chainId `0x2105`).
- Хостинг: GitHub Pages (`.github/workflows/pages.yml`), деплой при пуше в `main` и по расписанию каждые 20 минут. Домен в `CNAME`.
- Бэкенд «warehouse»: Cloudflare Worker + D1 (`warehouse/`, `wrangler.toml`). Только посты стены и голоса за посты.
- Локальный сервер: `npm run dev` → http://127.0.0.1:5505/.

## Смарт-контракт

`contracts/MetanoiaFace.sol`, развёрнут на Base по адресу `0xD7da6bE4D32cdFdf4889874Dd9C5ef982B16dCD2`.

- ERC-721 «FACE», написан вручную, без OpenZeppelin.
- Одна «лицо»-NFT на кошелёк; уникальность внешности через хеш (9 ячеек вкл/выкл + цвет).
- Картинка хранится on-chain строкой (`imageData`), `tokenURI` отдаёт data-JSON.
- `mintFor` доступен только адресу `MASTER`, зашитому в код (`0x26eA…Bc43`; тот же адрес, что `FOUNDER` во фронте).
- Тестов, скриптов деплоя и фреймворка (Foundry/Hardhat) нет.
- Нет механики юнитов, партий, казны, роялти и голосования.

## Страницы (`src/pages`)

Что из этого остаётся в MVP и как переименовывается: [ADR 0007](decisions/0007-site-sections-and-pages.md).

| Маршрут | Страница | Данные |
|---|---|---|
| `/`, `/u/:address` | Index: дом участника, инвентарь, посты | localStorage + warehouse |
| `/join` | Join: вход и минт FACE | контракт |
| `/face`, `/builderNFT` | Avatar studio | контракт |
| `/square` | Общая стена | warehouse |
| `/market` | Рынок вещей | localStorage |
| `/inhabitants` | Список участников | localStorage |
| `/role`, `/roles` | Запрос и подтверждение ролей | localStorage |
| `/runs`, `/runs/new`, `/runs/:id` | Партии производства | localStorage |
| `/tasks`, `/tasks/new`, `/tasks/:id` | Задачи | localStorage |
| `/proposals`, `/proposals/:id`, `/propose` | Предложения DAO | localStorage |
| `/treasury` | Казна | localStorage |

## Главные выводы

1. **Большая часть логики живёт в localStorage браузера:** роли, задачи, партии, DAO, рынок, участники. Эти данные видит только тот, кто их создал, на своём устройстве. Это прототип логики, а не рабочая система.
2. **Логика партий (`src/runs.js`) уже продумана**, её стоит перенести в спецификацию контрактов: два типа партии (`signature` от 13 юнитов и `crowd` с дедлайном), финансирование юнитами, блокировка средств, 14 дней на подтверждение получения, споры, возвраты при отмене.
3. **Хранилищ два:** Cloudflare D1 используется, Supabase (`src/supabase.js`, `supabase/home_posts.sql`) заготовлен, но не подключён (пакета нет в `package.json`). Одно из них надо убрать: Q10.
4. Адрес основателя зашит в код в двух местах (контракт и `src/dao.js`).
5. Название ветки упоминает Sepolia, но фронт и контракт работают в Base mainnet.

## Что стоит сохранить

- Avatar studio (`src/avatar.js`, `AvatarStudio.jsx`, `faceArtifact.js`): генерация лица.
- Подключение кошелька (`web3authContext.js`, `wallet.js`, `WalletBar.jsx`).
- Логику `runs.js`, `tasks.js`, `roles.js`, `dao.js` — как образец бизнес-правил.
