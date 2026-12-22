import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lint } from '../src/index.js';
import { CLASSIC_RU, GOOD_EN, MODERN_RU } from './good-prose.js';

const found = (text, options) => lint(text, options).findings.map(({ rule, text: phrase }) => `${rule}: ${phrase}`);
const rules = (text, options) => lint(text, options).findings.map(({ rule }) => rule);
const flags = (rule, texts) => { for (const text of texts) assert.deepEqual(rules(text), [rule], text); };
const clean = (texts) => { for (const text of texts) assert.deepEqual(found(text), [], text); };

test('good prose passes clean', () => {
  for (const text of [CLASSIC_RU, MODERN_RU, GOOD_EN]) {
    assert.ok(lint(text).words > 250);
    assert.deepEqual(found(text), []);
    assert.deepEqual(found(text.replace(/\n/g, '\r\n')), []);
  }
});

test('chatbot', () => {
  flags('chatbot', ['As an AI language model, I cannot say.', 'Certainly! Here is the text.', 'Как языковая модель, я не могу это знать.', 'Надеюсь, эта статья вам поможет.', 'Конечно! Вот план.']);
  clean(['Of course, here we stopped.', 'Конечно, вот так и живём.', 'Он сказал: это отличный вопрос для суда.', 'Надеюсь, это не дождь.']);
});

test('opener', () => {
  flags('opener', ["In today's fast-changing world, cats rule.", 'Let’s dive in.', 'Have you ever wondered why?', 'В современном мире всё сложно.', 'В современном\nбыстро меняющемся мире всё сложно.', 'В эпоху цифровых технологий пишут мало.', 'На сегодняшний день готово три дома.', 'Давайте вместе погрузимся в тему.']);
  clean(["In today's paper there was a note.", 'We let the dive boat go.', 'В эпоху Петра строили флот.', 'В наше время дома строили из дерева.', 'Он жил в современном доме.', 'Представьте, что лифт сломался.']);
});

test('filler', () => {
  flags('filler', ["It's worth noting that rain falls.", 'It is important to remember that rain falls.', 'Стоит отметить, что идёт дождь.', 'Следует также отметить рост цен.', 'Важно понимать, что дождь мокрый.']);
  clean(['It is important to wear a helmet.', 'The note is worth reading.', 'Учитель просил отметить отсутствующих.', 'Важно не опоздать.', 'Мне важно понимать соседа.']);
});

test('significance: word forms and words in between', () => {
  flags('significance', ['Sleep plays a vital role in health.', 'It is a testament to patience.', 'He left early, underscoring the tension.', 'Сон играет в жизни очень важную роль.', 'Игравшие важную роль люди ушли, а новые играют ключевую роль.', 'Это является неотъемлемой частью быта.', 'Роль сна трудно переоценить.', 'Это открывает перед нами новые горизонты.', 'Продажи выходят на принципиально новый уровень.']);
  assert.deepEqual(found('Он приехал, играл в карты, пил чай. Роль у него важная.'), []);
  clean(['She played the role of Nora.', 'The will and testament were read.', 'Он играет роль короля.', 'Дети играют в важную игру.', 'Она открыла новые консервы.', 'Лифт поднял нас на новый этаж.']);
});

test('hype', () => {
  flags('hype', ['Unlock the full power of tea.', 'We delve into soup.', 'It integrates: seamlessly connects to mail.', 'Раскройте свой потенциал.', 'Мы предлагаем индивидуальный подход к каждому клиенту.', 'Не стесняйтесь задавать вопросы.', 'Сделаем в кратчайшие сроки.', 'Это идеальный выбор для тех, кто спешит.']);
  clean(['Unlock the door with the power off.', 'The tapestry was old.', 'Он стеснялся задавать вопросы.', 'Погрузите ящики в машину.', 'Широкий выбор был невозможен.', 'Мощный мотор ревел.']);
});

test('office language', () => {
  flags('office', ['We utilize spoons.', 'Prior to lunch we left.', 'Отдел осуществляет контроль.', 'Доставка осуществляется курьером.', 'Необходимо произвести оплату.', 'Вышеуказанные лица ушли.', 'Приходить в обязательном порядке.', 'У нас имеет место беспорядок.', 'Он имел возможность уйти.']);
  clean(['CPU utilization is 40%.', 'Мечта осуществилась.', 'Он осуществил давнюю мечту.', 'Их план осуществился.', 'Завод производит кирпич.', 'Он произвёл впечатление.', 'Пароход имел место назначения.']);
});

test('summary only at the start of a sentence', () => {
  flags('summary', ['It rained.\n\nIn conclusion, it was wet.', 'Шёл дождь. В заключение скажу о зонтах.', 'Подводя итоги, назовём цифры.', '## Итог\n\nТаким образом, можно сделать вывод: сыро.']);
  clean(['He wrote it in conclusion of the deal.', 'Он провёл в заключении семь лет.', 'В заключение договора не верил никто.'.replace('В заключение', 'Он в заключение')]);
});

test('contrast', () => {
  flags('contrast', ["It's not just a phone, but a camera.", "This isn't just rain — it's a flood.", "It's not about money. It's about time.", 'Это не просто дом, а крепость.', 'Это не просто книга — это событие.']);
  clean(['Not just now, thanks.', 'He is not only tall but also kind.', 'Не просто так он пришёл.', 'Было не просто найти дом. Но мы нашли.', 'Не только он, но и она пришла.']);
  assert.deepEqual(rules('Он не только пел, но и играл. Она не только шила, но и вязала. Мы не только ели, но и пили.'), ['contrast']);
});

test('chains of verbal nouns', () => {
  flags('verbal-nouns', ['Нужно обеспечение повышения качества обслуживания.', 'Начато согласование проведения проверки исполнения.']);
  clean(['Время решения истекло.', 'Собрание компании в Германии.', 'Чтение, рисование и пение по средам.', 'Хранение без указания на создание.', 'Обсуждение решения суда.']);
});

test('overused words: only a cluster counts', () => {
  assert.deepEqual(rules('A robust and comprehensive tool can foster growth, enhance speed and streamline work.'), ['overused']);
  assert.deepEqual(rules('Данный модуль является ключевым и обеспечивает эффективное взаимодействие в рамках системы.'), ['overused']);
  clean(['A robust lock.', 'Сервер является узким местом. В рамках проекта его заменят.', 'Данные приходят по сети. По данным отчёта, данных мало. Мы сверили данные с данными за май.']);
});

test('rhythm, dashes, triples, bold, emoji', () => {
  const even = Array.from({ length: 14 }, (_, n) => `The red cat number ${n} sat down on the old mat today.`).join(' ');
  assert.deepEqual(rules(even), ['rhythm']);
  assert.deepEqual(rules('We tried it — it broke — we cried. '.repeat(6)), ['dashes']);
  clean(['Москва — столица. Волга — река. '.repeat(3), '- one — two\n'.repeat(12), '— Да, — сказал он.\n\n'.repeat(12)]);
  const triple = 'Soup was hot, salty and thick. Bread was dark, warm and fresh. ';
  assert.deepEqual(rules(triple.repeat(2)), ['triples']);
  clean([triple]);
  assert.deepEqual(rules('A **b** c **d** e. '.repeat(5)), ['bold']);
  assert.deepEqual(rules('- **Name:** some text here\n'.repeat(9)), ['bold']);
  clean(['- **name** some text here\n'.repeat(9)]);
  assert.deepEqual(rules('## 🚀 Go\n\n- ✅ a\n- 🎯 b\n- 💡 c\n'), ['emoji']);
  clean(['We shipped 🚀 it\n\n- ✅ a\n- b 🎯\n']);
});

test('code, links, quotations, comments and front matter are not checked', () => {
  clean([
    '---\ntitle: In conclusion\nx: seamless integration, delve into\n---\n\nText.',
    '```\nutilize\n```\n\n    delve into\n\nRun `utilize()` and `` delve into ` x ``.',
    '1. Step\n\n   ```sh\n   utilize\n   ```\n',
    'See [the site](https://a.io/utilize) or https://a.io/delve-into/utilize.',
    '[x]: https://a.io "utilize"\n<!-- utilize -->\n<img alt="utilize">\n',
    '> We utilize spoons.\n\nHe wrote "we utilize spoons" and “we delve into soup”. Он пишет: «осуществляет контроль», „в современном мире“.',
  ]);
  assert.deepEqual(found('A 5" pipe.\n\nWe utilize a 6" pipe.'), ['office: utilize'], 'inch marks are not quotations');
});

test('position, one remark for overlapping phrases, ignore comments, options', () => {
  const [first] = lint('\uFEFFOne.\r\n\r\nWe *utilize* it.').findings;
  assert.deepEqual([first.line, first.column, first.text], [3, 5, 'utilize']);
  assert.deepEqual(found('Давайте погрузимся в мир нейросетей.').length, 1);
  const text = '<!-- deslop: ignore -->\nWe utilize it.\nWe utilize it.\n\nWe utilize it. <!-- deslop: ignore office -->\n\nWe utilize it. <!-- deslop: ignore hype -->\n';
  assert.deepEqual(lint(text).findings.map(({ line }) => line), [7]);
  assert.deepEqual(found(`${text}\n<!-- deslop: ignore-file -->`), []);
  assert.deepEqual(found('We utilize it. We delve into it.', { disable: ['office'], allow: ['Delve'] }), []);
});

test('Russian text gets Russian advice', () => {
  const [{ reason, instead }] = lint('Отдел осуществляет контроль.').findings;
  assert.match(reason + instead, /канцелярит.*контролировать/s);
});
