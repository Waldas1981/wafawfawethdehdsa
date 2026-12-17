// ==UserScript==
// @name         Blooket answer-key helper
// @namespace    local.blooket.answerkey
// @version      1.0.0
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
  let saved = '';
  try { saved = localStorage.getItem(STORAGE_KEY) || ''; } catch (_) { /* storage unavailable */ }

  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;z-index:2147483647;right:10px;top:10px;width:300px;padding:12px;background:#fff;color:#222;border:2px solid #444;border-radius:8px;font:14px sans-serif;box-shadow:0 2px 12px #0005';
  panel.innerHTML = '<strong>Blooket answer-key helper</strong><p style="margin:8px 0">Enter a JSON object mapping each question to its correct answer.</p><textarea aria-label="Answer key" style="box-sizing:border-box;width:100%;height:110px"></textarea><div style="margin-top:6px"><button type="button" data-action="start">Save &amp; start</button> <button type="button" data-action="stop">Stop</button></div><p data-status role="status" style="margin:8px 0 0">Stopped</p>';
  const input = panel.querySelector('textarea');
  const status = panel.querySelector('[data-status]');
  input.value = saved || '{\n  "What is 2 + 2?": "4"\n}';
  document.body.appendChild(panel);

  panel.querySelector('[data-action="start"]').addEventListener('click', () => {
    try {
      const parsed = JSON.parse(input.value);
      if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object' ||
          Object.entries(parsed).some(([question, answer]) => !normalize(question) || typeof answer !== 'string' || !normalize(answer))) {
        throw new Error('Use a JSON object with non-empty question and answer strings.');
      }
      const entries = Object.entries(parsed).map(([question, answer]) => [normalize(question), normalize(answer)]);
      if (new Set(entries.map(([question]) => question)).size !== entries.length) {
        throw new Error('The answer key contains duplicate questions.');
      }
      key = Object.fromEntries(entries);
      try { localStorage.setItem(STORAGE_KEY, input.value); } catch (_) { /* can still run without saving */ }
      enabled = true;
      lastQuestion = null;
      status.textContent = 'Running; waiting for a question.';
    } catch (error) {
      enabled = false;
      status.textContent = `Could not start: ${error.message}`;
    }
  });
  panel.querySelector('[data-action="stop"]').addEventListener('click', () => {
    enabled = false;
    status.textContent = 'Stopped';
  });

  setInterval(() => {
    if (!enabled) return;
    const questions = [...document.querySelectorAll(QUESTION_SELECTOR)].filter(visible);
    if (questions.length !== 1) {
      lastQuestion = null;
      status.textContent = 'Waiting for one visible question.';
      return;
    }
    const question = normalize(questions[0].textContent);
    if (!question || question === lastQuestion) return;
    if (!Object.prototype.hasOwnProperty.call(key, question)) {
      status.textContent = 'No answer in the key for this question.';
      return;
    }
    const matches = [...document.querySelectorAll(ANSWER_SELECTOR)]
      .filter(element => visible(element) && normalize(element.textContent) === key[question]);
    if (matches.length !== 1) {
      status.textContent = 'Waiting for one matching answer choice.';
      return;
    }
    lastQuestion = question;
    matches[0].click();
    status.textContent = 'Selected the matching answer.';
  }, 500);
})();
