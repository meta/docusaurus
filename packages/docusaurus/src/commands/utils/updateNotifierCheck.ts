/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Detached process spawned by updateNotifier.ts, the CLI doesn't wait for it

import {outputFile} from '@docusaurus/fs';
import type {UpdateCheckCache} from './updateNotifier';

const FetchTimeoutMs = 10_000;

async function main(cacheFilePath: string): Promise<void> {
  const latestVersion = await fetchLatestVersion();
  const cache: UpdateCheckCache = {lastCheck: Date.now(), latestVersion};
  await outputFile(cacheFilePath, JSON.stringify(cache));
}

async function fetchLatestVersion(): Promise<string> {
  const registryUrl = (
    process.env.npm_config_registry ?? 'https://registry.npmjs.org'
  ).replace(/\/$/, '');
  const response = await fetch(
    `${registryUrl}/-/package/@docusaurus/core/dist-tags`,
    {signal: AbortSignal.timeout(FetchTimeoutMs)},
  );
  const distTags = (await response.json()) as {latest: string};
  return distTags.latest;
}

void main(process.argv[2]!);
