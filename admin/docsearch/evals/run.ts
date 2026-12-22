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

const Checks = [
  {name: 'Page found', key: 'foundPage'},
  {name: 'Page linked', key: 'linkedPage'},
  {name: 'Right fact', key: 'gaveFact'},
  {name: 'Right language', key: 'usedLanguage'},
] as const;

type Check = (typeof Checks)[number];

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
  const allRuns = allEvaluations.flatMap(({runs}) => runs);
  const searches = average(allRuns.map((run) => run.searches.length));
  const resultsLength = average(allRuns.map((run) => run.resultsLength));
  return `# Ask AI evaluation

${Checks.map((check) => createTotal(check, allRuns)).join('\n')}
- Average per answer: ${searches.toFixed(1)} searches, ${Math.round(resultsLength / 1000)} kB of search results

| ${Checks.map(({name}) => name).join(' | ')} | Question | Expected page |
| ${Checks.map(() => '---').join(' | ')} | --- | --- |
${allEvaluations.flatMap(createRows).join('\n')}
`;
}

function createTotal({name, key}: Check, runs: Run[]): string {
  return `- ${name}: ${runs.filter((run) => run[key]).length}/${runs.length}`;
}

// One row per run, with the question on the first one only
function createRows({question, runs}: Evaluation): string[] {
  return runs
    .map(formatChecks)
    .toSorted() // ✅ first: the same results always give the same git diff
    .map((checks, index) =>
      index === 0
        ? `| ${checks} | ${question.question} | \`${question.expectedPage}\` |`
        : `| ${checks} |  |  |`,
    );
}

// Aligned with the table header, to be readable in a terminal
function formatChecks(run: Run): string {
  return Checks.map(({name, key}) =>
    (run[key] ? '✅' : '❌').padEnd(name.length - 1),
  ).join(' | ');
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
