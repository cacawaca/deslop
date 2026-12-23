# deslop

![deslop: находит штампы ИИ в русском и английском](docs/cover.svg)

**«В современном мире сервис играет важную роль» — и читатель закрыл страницу. deslop находит такие фразы и подсказывает, что написать вместо них, по-русски и по-английски.**

[English version](README.md)

```console
$ npx github:cacawaca/deslop пост.md
пост.md
  1:1     opener        "В современном мире"
          дежурное начало, которое подойдёт к любой теме → начните с первого факта, который нужен читателю
  1:42    significance  "играет важную роль"
          заявляет о важности, но не показывает её → скажите, что именно он делает
  1:62    filler        "Важно отметить, что"
          слова перед мыслью → удалите и сразу скажите факт
  1:93    office        "осуществляет"
          канцелярит: официальный оборот вместо простого слова → замените одним глаголом: «осуществлять контроль» — «контролировать», «осуществляется доставка» — «доставляем»
  3:5     contrast      "не просто скрипт, а"
          «не просто X, а Y» спорит с тем, чего никто не говорил → скажите вторую половину
  3:49    verbal-nouns  "обеспечения повышения надёжности хранения"
          цепочка отглагольных существительных → разверните в глаголы: кто что делает

6 findings in 30 words, 1 file. Style hints, not proof of who wrote the text.
```

Тот же смысл после правки, замечаний нет:

> Если офис сгорит, у вас останутся вчерашние файлы. Каждую ночь в три часа скрипт копирует их в другой город.

Без зависимостей, без сети и без обращений к модели.

## Это не детектор ИИ

Люди писали так задолго до нейросетей, у людей модели этому и научились. deslop показывает слабые места текста. Он не знает, кто автор, и обвинять с его помощью студента, коллегу или писателя нельзя.

## Запуск

```bash
npx github:cacawaca/deslop README.md docs/       # .md, .markdown, .mdx, .txt
cat draft.txt | npx github:cacawaca/deslop -
npx github:cacawaca/deslop docs/ --max 10        # для CI: допустить до 10 замечаний
```

Нужен Node.js 20 или новее. Код 0: замечаний не больше, чем `--max`. Код 1: больше. Код 2: неверный вызов. Ассистента можно попросить: «прогони черновик через deslop и перепиши отмеченные предложения».

## Правила

| Правило | По-русски | По-английски |
| :- | :- | :- |
| `chatbot` | «Как языковая модель, я…» | "I hope this helps" |
| `opener` | «В современном мире» | "In today's fast-paced world" |
| `filler` | «Стоит отметить, что» | "It's important to note that" |
| `significance` | «играет важную роль» | "stands as a testament to" |
| `hype` | «индивидуальный подход» | "unlock the power of" |
| `office` | «осуществляет контроль», «произвести оплату» | "utilize", "prior to" |
| `summary` | «Подводя итоги» | "In conclusion" |
| `contrast` | «не просто дом, а крепость» | "not just a tool, but a partner" |
| `verbal-nouns` | «обеспечение повышения качества обслуживания» | |
| `overused` | данный, является, в рамках… | robust, crucial, foster… |
| `triples`, `dashes`, `rhythm` | тройки подряд, очень много тире, предложения одной длины | то же |
| `bold`, `emoji` | жирный на каждом шагу, эмодзи вместо маркеров | то же |

Последние три строки таблицы смотрят на текст целиком: за одно «является» или одно тире замечания не будет. Для русского порог тире выше, потому что без тире по-русски не напишешь. Словоформы и вставленные слова распознаются: «играла в этом деле очень важную роль».

«Данный» отличается от «данных», а «осуществил мечту» от «осуществил запуск». Код, ссылки, HTML, цитаты и всё, что стоит в кавычках, пропускается.

## Опции

| Опция | Что делает |
| :- | :- |
| `--disable dashes,bold` | выключить правила |
| `--allow данный` | разрешить слово или фразу (можно повторять) |
| `--max <n>` | сколько замечаний допустимо |
| `--config <файл>` | настройки; по умолчанию `.desloprc.json` здесь или в папке выше |
| `--json` | вывод для программ |

```json
{ "disable": ["dashes"], "allow": ["данный"] }
```

`<!-- deslop: ignore -->` действует на свою строку или на абзац под ней. `ignore hype,office` отключает только эти правила, `ignore-file` отключает проверку файла.

## Ограничения

- deslop знает список фраз и умеет считать. Смысла он не понимает: скучный текст может пройти, а штамп, поставленный нарочно, попадёт в отчёт.
- Он скорее промолчит, чем придерётся зря. Чехов, Толстой, Лермонтов, Остин и обычная техническая проза обязаны проходить без замечаний, это проверяют тесты.
- Договорам и приказам канцелярит положен. Для них начните с `--disable office,overused`.
- Только русский и английский. Совет даётся на языке фразы.

**Похожие инструменты:** [Vale](https://github.com/vale-cli/vale) и [textlint](https://github.com/textlint/textlint) — большие настраиваемые системы для корпоративных правил, [proselint](https://github.com/amperser/proselint) следит за английским. deslop меньше и работает без настройки, а русские правила в нём свои.

<!-- family -->
## Другие инструменты

Маленькие, без зависимостей, каждый делает одно дело.

| | |
| :- | :- |
| **Экономия токенов** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Дизайн** | [a11ypeek](https://github.com/cacawaca/a11ypeek) · [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [huekit](https://github.com/cacawaca/huekit) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Безопасность** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Код и агенты** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Разработка ИИ-приложений** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Тексты и данные** | [csvpeek](https://github.com/cacawaca/csvpeek) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

Лицензия: MIT
