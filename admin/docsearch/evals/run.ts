/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {askAgent, type AgentAnswer} from './askAgent.ts';
import {detectLanguage} from './detectLanguage.ts';
import {questions, type Question} from './questions.ts';

// The answers of the agent vary: a single run is not reliable
const RunsPerQuestion = 3;

const ReportPath = path.join(import.meta.dirname, 'report.md');
const AnswersPath = path.join(import.meta.dirname, 'answers.json');

type Run = AgentAnswer & {
  foundPage: boolean;
  linkedPage: boolean;
  gaveFact: boolean;
  usedLanguage: boolean;
};

type Evaluation = {question: Question; runs: Run[]};

const evaluations = await Promise.all(questions.map(evaluateQuestion));
const report = createReport(evaluations);

await fs.writeFile(ReportPath, report);
await fs.writeFile(AnswersPath, JSON.stringify(evaluations, null, 2));
console.log(report);

async function evaluateQuestion(question: Question): Promise<Evaluation> {
  const answers = await Promise.all(
    Array.from({length: RunsPerQuestion}, () => askAgent(question)),
  );
  return {
    question,
    runs: answers.map((answer) => gradeAnswer(question, answer)),
  };
}

function gradeAnswer(question: Question, answer: AgentAnswer): Run {
  const expectedLanguage = question.language ?? question.locale;
  const expectedUrl = `https://docusaurus.io${question.expectedPage}`;
  return {
    ...answer,
    foundPage: answer.resultUrls.some(
      (url) => url.split('#')[0] === expectedUrl,
    ),
    linkedPage: linksToPage(answer.text, expectedUrl),
    gaveFact: answer.text.includes(question.expectedFact),
    usedLanguage: detectLanguage(answer.text) === expectedLanguage,
  };
}

function linksToPage(text: string, pageUrl: string): boolean {
  const pageUrlRegex = new RegExp(`${RegExp.escape(pageUrl)}(?![\\w/-])`);
  return pageUrlRegex.test(text);
}

function createReport(allEvaluations: Evaluation[]): string {
  const rows = [
    createRow(
      '**All**',
      '',
      allEvaluations.flatMap(({runs}) => runs),
    ),
    ...allEvaluations.map(({question, runs}) =>
      createRow(question.question, `\`${question.expectedPage}\``, runs),
    ),
  ];
  return `# Ask AI evaluation

| Question | Expected page | Page found | Page linked | Right fact | Right language | Searches | Results size |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join('\n')}
`;
}

function createRow(question: string, expectedPage: string, runs: Run[]) {
  const searches = average(runs.map((run) => run.searches.length));
  const resultsLength = average(runs.map((run) => run.resultsLength));
  const cells = [
    question,
    expectedPage,
    formatScore(runs.map((run) => run.foundPage)),
    formatScore(runs.map((run) => run.linkedPage)),
    formatScore(runs.map((run) => run.gaveFact)),
    formatScore(runs.map((run) => run.usedLanguage)),
    searches.toFixed(1),
    `${Math.round(resultsLength / 1000)} kB`,
  ];
  return `| ${cells.join(' | ')} |`;
}

function formatScore(results: boolean[]): string {
  return `${results.filter(Boolean).length}/${results.length}`;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
