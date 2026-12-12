# 0007. Разделы и страницы сайта

- Статус: принято
- Дата: 2026-12-12
- Кто решил: основатель
- Задача: #6 (Q1)

## Контекст

На сайте 19 страниц-прототипов (Join, Face, Runs, Tasks, Proposals, Treasury, Market, Square, Inhabitants, Roles и др.), почти все на localStorage. Нужно решить, какие страницы есть на сайте и как они сгруппированы. Обязательный минимум MVP: паспорт, лента проектов, кнопка «Продолжить проект», доска задач со стейкингом.

## Решение

Сайт делится на четыре раздела. Первый описывает проект, три других — его техническая реализация. Названия страниц — привычные для интернета и DAO.

Все страницы из списка создаются сразу. **Рабочие** наполняются в MVP. Остальные пока показывают плашку *This page is under construction*.

Список сверен с тем, как устроены похожие проекты: страница DAO в Tally (обзор, предложения, участники, казна, параметры контрактов), юридический раздел Segmint (NFT с выдачей физической вещи: условия, условия доставки, приватность, дисклеймеры, раскрытие комиссий, контакты), доска задач Dework (заявка или взятие задачи, сдача работы, проверка, выплата, входящие уведомления).

### 1. Docs — о проекте

Что это, зачем и какие права у пользователя. Источник текстов — папка `docs/`.

| Страница | Адрес | MVP |
|---|---|---|
| Whitepaper | `/docs` | рабочая |
| How it works | `/docs/how-it-works` | рабочая |
| Values & Philosophy | `/docs/values` | рабочая |
| Terms of Use (права пользователя) | `/docs/terms` | рабочая |
| Risk Disclaimer | `/docs/risks` | рабочая |
| Fees (1% с перепродаж и др.) | `/docs/fees` | рабочая |
| Privacy Policy | `/docs/privacy` | заглушка |
| Shipping & Returns (условия выдачи вещей) | `/docs/shipping` | заглушка |
| Roadmap | `/docs/roadmap` | заглушка |
| FAQ | `/docs/faq` | заглушка |
| Smart contracts (адреса, аудит) | `/docs/contracts` | заглушка |
| Contact | `/docs/contact` | заглушка |

### 2. Account — аккаунт

| Страница | Было | Адрес | MVP |
|---|---|---|---|
| Sign up (вход, минт паспорта) | Join | `/join` | рабочая |
| Avatar | Face + builderNFT | `/avatar` | рабочая |
| Profile (паспорт, роль, мои проекты и задачи) | Index | `/profile/:address` | рабочая |
| Notifications | — | `/notifications` | заглушка |
| Wallet (баланс, стейки, выплаты) | — | `/wallet` | заглушка |
| My items (мои NFT-вещи) | часть Index | `/items` | заглушка |
| Settings | — | `/settings` | заглушка |

### 3. Production — производство

Полный цикл производства.

| Страница | Было | Адрес | MVP |
|---|---|---|---|
| Projects (лента, главная страница сайта) | Runs + Square | `/`, `/projects` | рабочая |
| Project (карточка, обсуждение) | Run | `/projects/:id` | рабочая |
| New project / «Продолжить проект» | RunNew | `/projects/new` | рабочая |
| Tasks (доска задач со стейкингом) | Tasks | `/tasks` | рабочая |
| Task (взять, сдать, принять работу) | Task | `/tasks/:id` | рабочая |
| New task | TaskNew | `/tasks/new` | рабочая |
| Marketplace | Market | `/market` | заглушка |
| Shipping (заказы и отправка, Q7) | — | `/shipping` | заглушка |

### 4. Protocol — управление

Как развивается сама идея: всё, что вне производства.

| Страница | Было | Адрес | MVP |
|---|---|---|---|
| Voting (1 паспорт = 1 голос) | Proposals | `/vote` | рабочая |
| Proposal | Proposal | `/vote/:id` | рабочая |
| New proposal | Propose | `/vote/new` | рабочая |
| Overview (участники, казна, активные голосования в цифрах) | — | `/protocol` | заглушка |
| Treasury | Treasury | `/treasury` | заглушка |
| Members | Inhabitants | `/members` | заглушка |
| Roles | Role, Roles | `/roles` | заглушка |
| Decisions (журнал решений) | — | `/decisions` | заглушка |

## Последствия

- Всего 35 страниц, из них 18 рабочих в MVP и 17 заглушек.
- Square как отдельная страница исчезает: лента и обсуждения теперь в Projects.
- В коде «партия» (`run`) переименовывается в `project`. Старые адреса (`/runs`, `/face`, `/builderNFT`, `/proposals`, `/propose`, `/inhabitants`, `/u/:address`, `/square`, `/role`) перенаправляют на новые.
- Тексты Terms of Use, Risk Disclaimer и Fees готовит основатель (юрист).
- Нужен общий компонент заглушки «This page is under construction» и меню из четырёх разделов.
