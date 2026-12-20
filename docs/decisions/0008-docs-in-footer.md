# 0008. Docs переезжает в футер

- Статус: принято
- Дата: 2026-12-14
- Кто решил: основатель

## Контекст

Решение 0007 делит сайт на четыре раздела: Docs, Account, Production, Protocol. В шапке теперь лого из частиц, которое при наведении превращается в названия разделов. Документация — справочная часть, её не нужно держать в главной навигации.

## Решение

Все страницы Docs из 0007 остаются по тем же адресам, но ссылки на них живут в футере, в двух колонках: Metanoia (Whitepaper, How it works, Values & Philosophy, Roadmap, FAQ, Smart contracts, Contact) и Legal (Terms of Use, Risk Disclaimer, Fees, Privacy Policy, Shipping & Returns). В шапке три раздела: Account, Production, Protocol.

## Последствия

- `src/sections.js`: у страниц Docs есть поле `group`, шапка берёт `HEADER_SECTIONS`, футер — `FOOTER_COLUMNS`.
- Список страниц в 0007 не меняется, меняется только место ссылок.
