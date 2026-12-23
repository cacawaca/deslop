# deslop

![deslop: Finds AI cliches in English and Russian](docs/cover.svg)

**Your text says "in today's fast-paced world" and "plays a crucial role", and the reader stops reading. deslop points at such phrases and says what to write instead, in English and in Russian.**

[Русская версия](README.ru.md)

```console
$ npx github:cacawaca/deslop post.md
post.md
  1:1     opener        "In today's fast-paced world"
          a stock opening that fits any topic → start with the first fact the reader needs
  1:38    significance  "play a crucial role"
          claims importance instead of showing it → say what it does
  2:1     filler        "It's important to note that"
          words before the thought → delete it and state the fact
  2:38    contrast      "isn't just a script, but "
          "not just X, but Y" denies something nobody said → say only the second half
  3:4     office        "utilize"
          office language: a stiff phrase for a simple word → use
  3:40    summary       "In conclusion"
          announces a conclusion → cut it if it repeats the text; otherwise begin with the new thought
  3:55    significance  "the possibilities are endless"
          claims importance instead of showing it → delete it

7 findings in 39 words, 1 file. Style hints, not proof of who wrote the text.
```

The same text after the edit, 0 findings:

> If the office burns down, you have yesterday's files. The script copies them to another city every night at three.

No dependencies, no network, no model calls.

## This is not an AI detector

People wrote these phrases long before language models did; that is where the models learned them. deslop shows weak places in a text. It cannot tell who wrote it, and it must not be used to accuse a student, a colleague or an author.

## Usage

```bash
npx github:cacawaca/deslop README.md docs/       # .md, .markdown, .mdx, .txt
cat draft.txt | npx github:cacawaca/deslop -
npx github:cacawaca/deslop docs/ --max 10        # for CI: allow up to 10 findings
```

Needs Node.js 20 or newer. Exit code 0: no more findings than `--max`; 1: more; 2: bad usage. An assistant can use it too: "run deslop on the draft and rewrite the marked sentences".

## Rules

| Rule | English example | Russian example |
| :- | :- | :- |
| `chatbot` | "I hope this helps" | «Как языковая модель, я…» |
| `opener` | "In today's fast-paced world" | «В современном мире» |
| `filler` | "It's important to note that" | «Стоит отметить, что» |
| `significance` | "stands as a testament to" | «играет важную роль» |
| `hype` | "unlock the power of" | «индивидуальный подход» |
| `office` | "utilize", "prior to" | «осуществляет контроль» |
| `summary` | "In conclusion" | «Подводя итоги» |
| `contrast` | "not just a tool, but a partner" | «не просто дом, а крепость» |
| `verbal-nouns` | | «обеспечение повышения качества обслуживания» |
| `overused` | robust, crucial, foster, enhance… | данный, является, в рамках… |
| `triples`, `dashes`, `rhythm` | lists of three one after another, very many dashes, sentences of equal length | the same |
| `bold`, `emoji` | bold everywhere, emoji as bullets | the same |

The last three rows look at the whole text: one "robust" or one dash is never reported. Russian word forms are recognised, and words in between too: «играла в этом деле очень важную роль».

Code, links, HTML, block quotes and anything inside quotation marks are skipped.

## Options

| Option | Effect |
| :- | :- |
| `--disable dashes,bold` | switch rules off |
| `--allow robust` | accept findings with this word or phrase (repeatable) |
| `--max <n>` | how many findings are acceptable |
| `--config <file>` | settings; by default `.desloprc.json` here or in a parent folder |
| `--json` | machine-readable output |

```json
{ "disable": ["dashes"], "allow": ["robust"] }
```

`<!-- deslop: ignore -->` covers its line, or the paragraph below it. `ignore hype,office` limits it to those rules, `ignore-file` covers the file.

## Limits

- It knows a list of phrases and a few counts. It does not understand the text, so a dull text can pass and a deliberate cliche will be reported.
- It prefers silence to a false alarm. Pages by Chekhov, Tolstoy, Austen and Darwin, and ordinary technical prose, must pass without findings; this is part of the tests.
- Legal and official documents have to use office language: there, start with `--disable office,overused`.
- Only English and Russian. The advice is in the language of the phrase.

**Related:** [Vale](https://github.com/vale-cli/vale) and [textlint](https://github.com/textlint/textlint) are large, configurable frameworks for a company style guide, and [proselint](https://github.com/amperser/proselint) covers general English usage. deslop is smaller and works without setup; its Russian rules are its own.

<!-- family -->
## More tools

Small, no dependencies, one job each.

| | |
| :- | :- |
| **Saving tokens** | [bigreads](https://github.com/cacawaca/bigreads) · [cachebreak](https://github.com/cacawaca/cachebreak) · [codeskim](https://github.com/cacawaca/codeskim) · [ctxbill](https://github.com/cacawaca/ctxbill) · [jsonslim](https://github.com/cacawaca/jsonslim) · [schemabrief](https://github.com/cacawaca/schemabrief) · [abbench](https://github.com/cacawaca/abbench) |
| **Design** | [a11ypeek](https://github.com/cacawaca/a11ypeek) · [contrastfix](https://github.com/cacawaca/contrastfix) · [darkgap](https://github.com/cacawaca/darkgap) · [design-direction](https://github.com/cacawaca/design-direction) · [huekit](https://github.com/cacawaca/huekit) · [offgrid](https://github.com/cacawaca/offgrid) · [sloplook](https://github.com/cacawaca/sloplook) · [spriteproof](https://github.com/cacawaca/spriteproof) |
| **Safety** | [hiddenink](https://github.com/cacawaca/hiddenink) · [redactpipe](https://github.com/cacawaca/redactpipe) · [skillguard](https://github.com/cacawaca/skillguard) · [staylane](https://github.com/cacawaca/staylane) |
| **Code and agents** | [shiftbook](https://github.com/cacawaca/shiftbook) · [agentsync](https://github.com/cacawaca/agentsync) · [diffdesk](https://github.com/cacawaca/diffdesk) · [envgap](https://github.com/cacawaca/envgap) · [ghostimport](https://github.com/cacawaca/ghostimport) · [handoff](https://github.com/cacawaca/handoff) · [lazyscan](https://github.com/cacawaca/lazyscan) · [realapi](https://github.com/cacawaca/realapi) · [truexit](https://github.com/cacawaca/truexit) · [winwise](https://github.com/cacawaca/winwise) |
| **Building AI apps** | [anytoken](https://github.com/cacawaca/anytoken) · [fakellm](https://github.com/cacawaca/fakellm) · [jsonmend](https://github.com/cacawaca/jsonmend) · [mcpcheck](https://github.com/cacawaca/mcpcheck) · [mdchunk](https://github.com/cacawaca/mdchunk) · [minieval](https://github.com/cacawaca/minieval) · [sturdyfetch](https://github.com/cacawaca/sturdyfetch) |
| **Text and data** | [csvpeek](https://github.com/cacawaca/csvpeek) · [i18ngap](https://github.com/cacawaca/i18ngap) · [keepaccents](https://github.com/cacawaca/keepaccents) · [readmeproof](https://github.com/cacawaca/readmeproof) · [texttraps](https://github.com/cacawaca/texttraps) · [srtcheck](https://github.com/cacawaca/srtcheck) |
<!-- /family -->

## License

MIT
