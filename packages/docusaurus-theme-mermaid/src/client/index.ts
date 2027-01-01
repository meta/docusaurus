/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useState, useEffect, useMemo, useId, useRef} from 'react';
import {useColorMode, useThemeConfig} from '@docusaurus/theme-common';
import {loadMermaid} from './loadMermaid';

import type {RenderResult, MermaidConfig} from 'mermaid';
import type {ThemeConfig} from '@docusaurus/theme-mermaid';

// Stable className to allow users to easily target with CSS
export const MermaidContainerClassName = 'docusaurus-mermaid-container';

export function useMermaidThemeConfig(): ThemeConfig['mermaid'] {
  return (useThemeConfig() as unknown as ThemeConfig).mermaid;
}

export function useMermaidConfig(): MermaidConfig {
  const {colorMode} = useColorMode();
  const mermaidThemeConfig = useMermaidThemeConfig();

  const theme = mermaidThemeConfig.theme[colorMode];
  const {options} = mermaidThemeConfig;

  return useMemo(
    () => ({startOnLoad: false, ...options, theme}),
    [theme, options],
  );
}

let renderQueue: Promise<unknown> = Promise.resolve();

export function resetRenderQueueForTest(): void {
  renderQueue = Promise.resolve();
}

export async function renderMermaid({
  id,
  text,
  config,
}: {
  id: string;
  text: string;
  config: MermaidConfig;
}): Promise<RenderResult> {
  const run = async (): Promise<RenderResult> => {
    const mermaid = await loadMermaid();

    /*
    Mermaid API is really weird :s
    It is a big mutable singleton with multiple config levels
    Note: most recent API type definitions are missing

    There are 2 kind of configs:

    - siteConfig: some kind of global/protected shared config
      you can only set with "initialize"

    - config/currentConfig
      the config the renderer will use
      it is reset to siteConfig before each render
      but it can be altered by the mermaid txt content itself through directives

    To use a new mermaid config (on colorMode change for example) we should
    update siteConfig, and it can only be done with initialize()
     */
    mermaid.initialize(config);

    // Mermaid's internal render() uses CSS query selectors (e.g. '#' + id),
    // which throw a SyntaxError on colons or leading digits.
    // Sanitize the ID so it is selector-safe for both Mermaid and DOM lookups.
    const sanitized = id.replace(/[^\w-]/g, '_');
    const safeId =
      /^\d/.test(sanitized) || !sanitized ? `m_${sanitized}` : sanitized;
    const errorContainerId = `d${safeId}`;
    const preExistingElement =
      typeof document !== 'undefined'
        ? document.getElementById(errorContainerId)
        : null;

    try {
      return await mermaid.render(safeId, text);
    } catch (e) {
      // Because Mermaid add a weird SVG/Message to the DOM on error
      // https://github.com/mermaid-js/mermaid/issues/3205#issuecomment-1719620183
      // Remove only the container created during this render attempt.
      if (typeof document !== 'undefined') {
        const currentElement = document.getElementById(errorContainerId);
        if (currentElement && currentElement !== preExistingElement) {
          currentElement.remove();
        }
      }
      throw e;
    }
  };

  // Multiple diagrams on a page mount concurrently. Mermaid is a mutable
  // singleton, so concurrent initialize() + render() calls can corrupt
  // internal state and produce empty SVGs. We serialize renders in a queue.
  const result = renderQueue.then(run, run);
  renderQueue = result.catch(() => {});
  return result;
}

export function useMermaidRenderResult({
  text,
  config: providedConfig,
}: {
  text: string;
  config?: MermaidConfig;
}): RenderResult | null {
  const [result, setResult] = useState<RenderResult | null>(null);
  const id = useId();
  const renderCount = useRef(0);

  /*
  For flexibility, we allow the hook to receive a custom Mermaid config
  The user could inject a modified version of the default config for example
   */
  const defaultMermaidConfig = useMermaidConfig();
  const config = providedConfig ?? defaultMermaidConfig;

  useEffect(() => {
    let isCancelled = false;

    // Mermaid removes existing DOM elements with the requested ID. Reusing an
    // ID can delete the displayed SVG, which React won't restore if the new
    // SVG markup is identical. Give every render its own ID instead.
    renderMermaid({id: `${id}-${renderCount.current++}`, text, config})
      // TODO maybe try to use Suspense here and throw the promise?
      // See also https://github.com/pmndrs/suspend-react
      .then((res) => {
        if (!isCancelled) {
          setResult(res);
        }
      })
      .catch((e) => {
        if (!isCancelled) {
          // Funky way to trigger parent React error boundary
          // See https://x.com/sebastienlorber/status/1628340871899893768
          setResult(() => {
            throw e;
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [id, text, config]);

  return result;
}
