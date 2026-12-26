import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatProblem, generateProblems, INITIAL_CONFIG, generateWorksheets } from '../src/utils/oralcalc.ts';

import { worksheetPage, QUESTIONS_PER_PAGE } from '../src/utils/worksheetLayout.ts';

test('preview and export cover each question once, including page boundaries', () => {
  assert.equal(QUESTIONS_PER_PAGE, 92);
  for (const count of [1, 88, 89, 92, 93, 184, 185, 300]) {
    const questions = Array.from({ length: count }, (_, i) => i);
    const pages = Array.from({ length: Math.ceil(count / QUESTIONS_PER_PAGE) }, (_, i) => worksheetPage(questions, i));
    assert.deepEqual(pages.flat(), questions);
    assert.ok(pages.every((page) => page.length > 0 && page.length <= QUESTIONS_PER_PAGE));
  }
});

const all = { add: true, sub: true, mul: true, div: true };

function config(overrides = {}) {
  return { ...INITIAL_CONFIG, count: 300, operandCount: 3, operators: all, ...overrides };
}

function randomSequence(t, sequence = []) {
  let seed = 42;
  t.mock.method(Math, 'random', () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return sequence.shift() ?? seed / 2 ** 32;
  });
}

test('group addition and subtraction before multiplication and division', () => {
  const problem = { index: 1, operands: [2, 3, 0], operators: ['add', 'mul'], answer: 0, blankOperandIndex: null };
  assert.equal(formatProblem(problem, true), '1. (2 + 3) × 0 = 0');
  assert.equal(
    formatProblem({ ...problem, operands: [8, 2, 3], operators: ['sub', 'div'], blankOperandIndex: 1, answer: 2 }, true),
    '1. (8 − ____) ÷ 3 = 2',
  );
  assert.equal(formatProblem({ ...problem, operators: ['mul', 'sub'] }), '1. 2 × 3 − 0 = ____');
  assert.equal(formatProblem({ ...problem, operators: ['sub', 'add'] }), '1. 2 − 3 + 0 = ____');
});

test('only round at the end of a multi-step calculation', (t) => {
  randomSequence(t, [0.9, 0, 0.33, 0.95, 0.95]);
  const { questions } = generateProblems(config({ count: 1, max: 3, operators: { mul: true, div: true }, divisionIntegerOnly: false }));
  const [problem] = questions;
  assert.deepEqual(problem.operands, [1, 3, 3]);
  assert.deepEqual(problem.operators, ['div', 'mul']);
  assert.equal(problem.answer, 1);
});

function compute(operands, operators) {
  return operators.reduce((value, operator, i) => {
    const rhs = operands[i + 1];
    if (operator === 'add') return value + rhs;
    if (operator === 'sub') return value - rhs;
    if (operator === 'mul') return value * rhs;
    return value / rhs;
  }, operands[0]);
}

test('every blank has exactly one solution in the operand range', (t) => {
  randomSequence(t);
  for (const divisionIntegerOnly of [true, false]) {
    for (const operandCount of [2, 3, 'mixed']) {
      const { questions, error } = generateProblems(config({ max: 10, divisionIntegerOnly, operandCount, showAnswerWithRandomBlankOperand: true }));
      assert.equal(error, undefined);
      assert.equal(questions.length, 300);
      for (const q of questions) {
        const candidates = [];
        for (let value = 0; value <= 10; value++) {
          const operands = q.operands.with(q.blankOperandIndex, value);
          if (Math.abs(compute(operands, q.operators) - q.answer) < 1e-9) candidates.push(value);
        }
        assert.deepEqual(candidates, [q.operands[q.blankOperandIndex]], JSON.stringify(q));
        assert.equal(formatProblem(q, true).match(/____/g)?.length, 1);
      }
    }
  }
});

test('mixed arithmetic uses the full intermediate result and respects division constraints', (t) => {
  randomSequence(t);
  for (const divisionIntegerOnly of [true, false]) {
    const { worksheets, error } = generateWorksheets(config({ divisionIntegerOnly, allowNegativeSubtraction: true }), 20);
    assert.equal(error, undefined);
    assert.equal(worksheets.length, 20);
    for (const { questions } of worksheets) {
      assert.equal(questions.length, 300);
      for (const q of questions) {
        const expected = compute(q.operands, q.operators);
        assert.ok(Number.isFinite(expected));
        assert.equal(q.answer, Number(expected.toFixed(2)));
        if (divisionIntegerOnly) assert.ok(Number.isInteger(expected));
        assert.equal(q.blankOperandIndex, null);
      }
    }
  }
});

test('invalid ranges, impossible blanks and invalid counts report a useful error', () => {
  for (const overrides of [
    { count: 2.5 },
    { min: NaN },
    { max: 3.5 },
    { max: Infinity, operators: { add: true } },
    { max: 0, operators: { mul: true }, showAnswerWithRandomBlankOperand: true },
  ]) {
    const result = generateProblems(config(overrides));
    assert.ok(result.error);
    assert.deepEqual(result.questions, []);
  }
});
