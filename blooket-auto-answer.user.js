// ==UserScript==
// @name         Blooket answer-key helper
// @namespace    local.blooket.answerkey
// @version      1.1.0
// @description  Select answers from your own question-and-answer key.
// @match        https://play.blooket.com/*
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // Blooket may change these class names. Update them if the page layout changes.
  const QUESTION_SELECTOR = '[class*="questionText"]';
  const ANSWER_SELECTOR = '[class*="answerContainer"]';
  const STORAGE_KEY = 'blooket-answer-key-helper-v1';
  const normalize = text => text.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
  const visible = element => element.getClientRects().length > 0;

  let key = {};
  let enabled = false;
  let lastQuestion = null;
  let pendingQuestion = null;
  let answerAt = 0;
  let saved = '';
  try { saved = localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { /* storage unavailable */ }

  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;z-index:2147483647;right:10px;top:10px;width:300px;padding:12px;background:#fff;color:#222;border:2px solid #444;border-radius:8px;font:14px sans-serif;box-shadow:0 2px 12px #0005';
  panel.innerHTML = '<strong>Blooket answer-key helper</strong><p style="margin:8px 0">Enter or load a JSON answer key.</p><input type="file" accept=".json,application/json" aria-label="Load answer key"><textarea aria-label="Answer key" style="box-sizing:border-box;width:100%;height:110px"></textarea><div style="margin-top:6px"><button type="button" data-action="start">Save &amp; start</button> <button type="button" data-action="stop">Stop</button></div><p data-status role="status" style="margin:8px 0 0">Stopped</p>';
  const input = panel.querySelector('textarea');
  const status = panel.querySelector('[data-status]');
  input.value = saved || '{\n  "What is 2 + 2?": "4"\n}';
  document.body.appendChild(panel);

  panel.querySelector('input[type="file"]').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    enabled = false;
    pendingQuestion = null;
    if (file.size > 1024 * 1024) {
      status.textContent = 'File is too large (maximum 1 MB).';
      return;
    }
    try {
      input.value = await file.text();
      status.textContent = 'File loaded. Click Save & start to validate it.';
    } catch (_) {
      status.textContent = 'Could not read the file.';
    }
  });

  panel.querySelector('[data-action="start"]').addEventListener('click', () => {
    try {
      const parsed = JSON.parse(input.value);
      // Some quiz exports store each question with a correctAnswers array.
      const records = Array.isArray(parsed) ? parsed :
        parsed && Array.isArray(parsed.questions) ? parsed.questions : null;
      const entries = records ? records.map(record => {
        if (!record || typeof record.question !== 'string' ||
            !Array.isArray(record.correctAnswers) || !record.correctAnswers.length ||
            record.correctAnswers.some(answer => typeof answer !== 'string' || !normalize(answer))) {
          throw new Error('Each question must have a question string and a non-empty correctAnswers array.');
        }
        return [record.question, record.correctAnswers];
      }) : parsed && typeof parsed === 'object' ?
        Object.entries(parsed).map(([question, answer]) => [question, [answer]]) : null;
      if (!entries || !entries.length || entries.some(([question, answers]) =>
          !normalize(question) || answers.some(answer => typeof answer !== 'string' || !normalize(answer)))) {
        throw new Error('Use a question-to-answer object or a questions array with correctAnswers.');
      }
      const normalized = entries.map(([question, answers]) => [normalize(question), answers.map(normalize)]);
      if (new Set(normalized.map(([question]) => question)).size !== normalized.length) {
        throw new Error('The answer key contains duplicate questions.');
      }
      key = Object.fromEntries(normalized);
      try { localStorage.setItem(STORAGE_KEY, input.value); } catch (_) { /* can still run without saving */ }
      enabled = true;
      lastQuestion = null;
      pendingQuestion = null;
      status.textContent = 'Running; waiting for a question.';
    } catch (error) {
      enabled = false;
      status.textContent = `Could not start: ${error.message}`;
    }
  });
  panel.querySelector('[data-action="stop"]').addEventListener('click', () => {
    enabled = false;
    pendingQuestion = null;
    status.textContent = 'Stopped';
  });

  setInterval(() => {
    if (!enabled) return;
    const questions = [...document.querySelectorAll(QUESTION_SELECTOR)].filter(visible);
    if (questions.length !== 1) {
      lastQuestion = null;
      pendingQuestion = null;
      status.textContent = 'Waiting for one visible question.';
      return;
    }
    const question = normalize(questions[0].innerText || questions[0].textContent);
    if (!question || question === lastQuestion) return;
    if (pendingQuestion !== question) pendingQuestion = null;
    if (!Object.prototype.hasOwnProperty.call(key, question)) {
      status.textContent = 'No answer in the key for this question.';
      return;
    }
    const matches = [...document.querySelectorAll(ANSWER_SELECTOR)]
      .filter(element => visible(element) && key[question].includes(normalize(element.innerText || element.textContent)));
    if (matches.length !== 1) {
      status.textContent = 'Waiting for one matching answer choice.';
      return;
    }
    if (pendingQuestion !== question) {
      pendingQuestion = question;
      answerAt = Date.now() + 1000 + Math.random() * 2000;
      status.textContent = 'Matching answer found; waiting before selecting.';
      return;
    }
    if (Date.now() < answerAt) return;
    lastQuestion = question;
    pendingQuestion = null;
    matches[0].click();
    status.textContent = 'Selected the matching answer.';
  }, 500);
})();
