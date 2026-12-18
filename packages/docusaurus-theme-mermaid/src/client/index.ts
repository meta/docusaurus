/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {use, useEffect, useMemo, useState} from 'react';
import {useColorMode, useThemeConfig} from '@docusaurus/theme-common';
import {loadMermaid} from './loadMermaid';

import type {RenderResult, MermaidConfig} from 'mermaid';
import type {ThemeConfig} from '@docusaurus/theme-mermaid';

// Stable className to allow users to easily target with CSS
export const MermaidContainerClassName = 'docusaurus-mermaid-container';

export type ColorModeMermaidConfigs = {
  light: MermaidConfig;
  dark: MermaidConfig;
};

// Rendering errors are values: SSG fails the build on thrown errors
// See packages/docusaurus/src/client/renderToHtml.tsx
export type MermaidRenderOutcome =
  | {result: RenderResult; error?: undefined}
  | {result?: undefined; error: Error};

export function useMermaidThemeConfig(): ThemeConfig['mermaid'] {
  return (useThemeConfig() as unknown as ThemeConfig).mermaid;
}

// Both color modes are rendered: SSG doesn't know the visitor's color mode
export function useMermaidConfigs(): ColorModeMermaidConfigs {
  const {theme, options} = useMermaidThemeConfig();
  return useMemo(
    () => ({
      light: {...options, theme: theme.light},
      dark: {...options, theme: theme.dark},
    }),
    [theme, options],
  );
}

export function useMermaidConfig(): MermaidConfig {
  const {colorMode} = useColorMode();
  return useMermaidConfigs()[colorMode];
}

async function renderMermaid({
  text,
  config,
}: {
  text: string;
  config: MermaidConfig;
}): Promise<MermaidRenderOutcome> {
  try {
    const mermaid = await loadMermaid();
    // Without an id, the SVG ids are a hash of the text and config, so the
    // server and client outputs are identical
    await mermaid.prepare(text, {config});
    // eslint-disable-next-line no-restricted-syntax -- no I/O: renders what prepare() loaded
    return {result: mermaid.renderSync(text, {config})};
  } catch (error) {
    return {error: error as Error};
  }
}

// use() needs the same promise on every render, until it resolves
const renderCache = new Map<string, Promise<MermaidRenderOutcome>>();

// Bounded: SSG renders every diagram of the site in the same process
const RenderCacheMaxSize = 200;

function renderMermaidCached(params: {
  text: string;
  config: MermaidConfig;
}): Promise<MermaidRenderOutcome> {
  const key = JSON.stringify(params);
  let promise = renderCache.get(key);
  if (!promise) {
    promise = renderMermaid(params);
    renderCache.set(key, promise);
    if (renderCache.size > RenderCacheMaxSize) {
      renderCache.delete(renderCache.keys().next().value!);
    }
  }
  return promise;
}

/**
 * Suspends until the diagram is rendered.
 * Wrap the calling component in a <Suspense> boundary.
 */
export function useMermaidRenderOutcome({
  text,
  config,
}: {
  text: string;
  config: MermaidConfig;
}): MermaidRenderOutcome {
  return use(renderMermaidCached({text, config}));
}

/**
 * Renders the diagram after mount: unlike useMermaidRenderOutcome(), the
 * diagram is missing from the static HTML.
 */
export function useMermaidRenderResult({
  text,
  config: providedConfig,
}: {
  text: string;
  config?: MermaidConfig;
}): RenderResult | null {
  const [result, setResult] = useState<RenderResult | null>(null);

  /*
  For flexibility, we allow the hook to receive a custom Mermaid config
  The user could inject a modified version of the default config for example
   */
  const defaultMermaidConfig = useMermaidConfig();
  const config = providedConfig ?? defaultMermaidConfig;

  useEffect(() => {
    void renderMermaidCached({text, config}).then((outcome) => {
      // Funky way to trigger parent React error boundary
      // See https://x.com/sebastienlorber/status/1628340871899893768
      setResult(() => {
        if (outcome.error) {
          throw outcome.error;
        }
        return outcome.result;
      });
    });
  }, [text, config]);

  return result;
}
