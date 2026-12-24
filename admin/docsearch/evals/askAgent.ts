/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {setTimeout} from 'node:timers/promises';
import versions from '../../../website/versions.json' with {type: 'json'};
import type {Question} from './questions.ts';

// Keep in sync with themeConfig.algolia in website/docusaurus.config.ts
const AppId = 'X1Z85QJPUV';
const SearchApiKey = 'bf7211c161e8205da2f933a02534105a';
const AgentId = '7ffbe201-3556-4bd1-b252-022b0ea594c4';
const AgentIndex = 'Docusaurus Crawler v2 - Markdown Index';

// Agent Studio returns the same cached answers without cache=false
const AgentUrl = `https://${AppId}.algolia.net/agent-studio/1/agents/${AgentId}/completions?stream=true&compatibilityMode=ai-sdk-5&cache=false`;

const MaxAttempts = 3;
const RetryDelayMs = 3000;
const TimeoutMs = 60_000;

/** A section of a page */
type SearchResult = {url: string; text: string};

export type AgentAnswer = {
  searches: string[];
  /** Results of all the searches, in the order the agent got them */
  results: SearchResult[];
  text: string;
};

type AgentEvent =
  | {type: 'tool-input-available'; input: {queries?: {query: string}[]}}
  | {type: 'tool-output-available'; output: {hits?: SearchResult[]}}
  | {type: 'text-delta'; delta: string}
  | {type: 'error'; errorText: string}
  | {type: 'finish'};

export async function askAgent(question: Question): Promise<AgentAnswer> {
  const events = await retry(() => fetchAgentEvents(question));
  return toAgentAnswer(events);
}

async function fetchAgentEvents(question: Question): Promise<AgentEvent[]> {
  const response = await fetch(AgentUrl, {
    method: 'POST',
    signal: AbortSignal.timeout(TimeoutMs),
    headers: {
      'Content-Type': 'application/json',
      'X-Algolia-Application-Id': AppId,
      'X-Algolia-API-Key': SearchApiKey,
    },
    body: JSON.stringify({
      messages: [
        {role: 'user', parts: [{type: 'text', text: question.question}]},
      ],
      algolia: {
        searchParameters: {
          [AgentIndex]: {facetFilters: getContextualFilters(question)},
        },
      },
    }),
  });

  const body = await response.text();
  const events = parseEventStream(body);
  const error = events.find((event) => event.type === 'error');
  if (error || !events.some((event) => event.type === 'finish')) {
    throw new Error(
      `The agent didn't answer "${question.question}" (HTTP ${response.status}): ${error?.errorText ?? body.slice(-500)}`,
    );
  }
  return events;
}

// Same filters as the website, see /docs/search#contextual-search
function getContextualFilters({locale, version = versions[0]}: Question) {
  return [
    `language:${locale}`,
    [
      'docusaurus_tag:default',
      `docusaurus_tag:docs-default-${version}`,
      'docusaurus_tag:docs-community-current',
      'docusaurus_tag:docs-docs-tests-current',
      'docusaurus_tag:docs-infima-current',
    ],
  ];
}

function parseEventStream(body: string): AgentEvent[] {
  return body
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line) => JSON.parse(line.slice('data: '.length)) as AgentEvent);
}

function toAgentAnswer(events: AgentEvent[]): AgentAnswer {
  const searches = events
    .filter((event) => event.type === 'tool-input-available')
    .flatMap((event) => event.input.queries ?? [])
    .map(({query}) => query);

  const results = events
    .filter((event) => event.type === 'tool-output-available')
    .flatMap((event) => event.output.hits ?? []);

  const text = events
    .filter((event) => event.type === 'text-delta')
    .map((event) => event.delta)
    .join('');

  return {
    searches,
    results,
    text,
  };
}

// The model provider is sometimes overloaded
async function retry<T>(fn: () => Promise<T>, attempt = 1): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (attempt === MaxAttempts) {
      throw error;
    }
    await setTimeout(RetryDelayMs);
    return retry(fn, attempt + 1);
  }
}
