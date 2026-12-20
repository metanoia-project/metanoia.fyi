# Metanoia: документация

Архитектура и правила проекта описаны здесь, в документах. Код должен соответствовать документам, а не наоборот. Если они расходятся, сначала правим документ (или записываем решение в `decisions/`), потом код.

| Документ | О чём |
|---|---|
| [vision.md](vision.md) | Идея, эксперимент, зачем всё это |
| [economics.md](economics.md) | Юниты, токены, NFT, прибыль, казна |
| [governance.md](governance.md) | Кто и как принимает решения в DAO |
| [architecture.md](architecture.md) | Целевая архитектура системы |
| [profile.md](profile.md) | Профиль-комната: данные, предметы, права, связь с протоколом |
| [room-functions.md](room-functions.md) | Что делает каждая вещь в комнате и коннекторы к музыке, YouTube, сообщениям |
| [room-interaction.md](room-interaction.md) | План оживления комнаты: ходьба и поза персонажа, сцены вещей, пиксельный браузер, размеры задач |
| [contracts.md](contracts.md) | Спецификация смарт-контрактов (черновик) |
| [current-state.md](current-state.md) | Что уже есть в коде на 12.12.2026 |
| [art-style.md](art-style.md) | Стиль своих предметов комнаты: сетка, свет, контур, палитра |
| [open-questions.md](open-questions.md) | Вопросы, по которым нужно принять решение |
| [backlog.md](backlog.md) | Задачи по этапам |
| [decisions/](decisions/) | Журнал принятых решений (ADR). Всё публично: [0006](decisions/0006-public-by-default.md) |

## Как пользоваться

- Новое решение оформляем файлом `decisions/NNNN-краткое-название.md` по шаблону [decisions/0000-template.md](decisions/0000-template.md).
- Закрытый открытый вопрос переносим из `open-questions.md` в решение и обновляем затронутые документы.
- Задачи из `backlog.md` по мере работы переносим в GitHub Issues.
