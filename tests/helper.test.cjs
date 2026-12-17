const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function setup() {
  const handlers = {};
  const input = { value: '' };
  const status = { textContent: '' };
  const controls = {
    textarea: input,
    '[data-status]': status,
    '[data-action="start"]': { addEventListener: (_, fn) => { handlers.start = fn; } },
    '[data-action="stop"]': { addEventListener: (_, fn) => { handlers.stop = fn; } },
    'input[type="file"]': { addEventListener: (_, fn) => { handlers.file = fn; } },
  };
  let now = 0;
  let question = 'What is 2 + 2?';
  let clicks = 0;
  const q = { getClientRects: () => [1], get textContent() { return question; } };
  const answer = { getClientRects: () => [1], textContent: '4', click: () => { clicks++; } };
  let poll;
  const document = {
    createElement: () => ({ style: {}, querySelector: selector => controls[selector] }),
    body: { appendChild() {} },
    querySelectorAll: selector => selector.includes('questionText') ? [q] : [answer],
  };
  vm.runInNewContext(fs.readFileSync('blooket-auto-answer.user.js', 'utf8'), {
    document, localStorage: { getItem: () => null, setItem() {} },
    setInterval: fn => { poll = fn; }, Date: { now: () => now }, Math: { random: () => 0 },
  });
  return { handlers, input, status, poll, advance: ms => { now += ms; },
    setQuestion: value => { question = value; }, get clicks() { return clicks; } };
}

test('matches exported questions after a delay, and only clicks once', () => {
  const app = setup();
  app.input.value = JSON.stringify({ questions: [{ question: 'What is 2 + 2?', correctAnswers: ['4'] }] });
  app.handlers.start();
  app.poll();
  assert.equal(app.clicks, 0);
  app.advance(1000);
  app.poll();
  app.poll();
  assert.equal(app.clicks, 1);
});

test('does not answer a changed or unknown question', () => {
  const app = setup();
  app.input.value = JSON.stringify({ 'What is 2 + 2?': '4' });
  app.handlers.start();
  app.poll();
  app.setQuestion('Unknown question');
  app.advance(3000);
  app.poll();
  assert.equal(app.clicks, 0);
});

test('rejects duplicate normalized questions', () => {
  const app = setup();
  app.input.value = JSON.stringify({ 'Question': 'one', ' question ': 'two' });
  app.handlers.start();
  assert.match(app.status.textContent, /duplicate/);
});
