/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {Suspense, useEffect, useRef, type ReactNode} from 'react';
import {ErrorBoundaryError} from '@docusaurus/theme-common';
import {
  MermaidContainerClassName,
  useMermaidConfigs,
  useMermaidRenderOutcome,
} from '@docusaurus/theme-mermaid/client';
import type {Props} from '@theme/Mermaid';
import type {MermaidConfig, RenderResult} from 'mermaid';

import styles from './styles.module.css';

function MermaidRenderResult({
  renderResult,
  className,
}: {
  renderResult: RenderResult;
  className?: string;
}): ReactNode {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const div = ref.current!;
    renderResult.bindFunctions?.(div);
  }, [renderResult]);

  return (
    <div
      ref={ref}
      className={`${MermaidContainerClassName} ${styles.container} ${className ?? ''}`}
      dangerouslySetInnerHTML={{__html: renderResult.svg}}
    />
  );
}

function MermaidColorMode({
  value,
  config,
  className,
}: {
  value: string;
  config: MermaidConfig;
  className?: string;
}): ReactNode {
  const {result, error} = useMermaidRenderOutcome({text: value, config});
  if (error) {
    return (
      <div className={className}>
        <ErrorBoundaryError error={error} />
      </div>
    );
  }
  return <MermaidRenderResult renderResult={result} className={className} />;
}

function MermaidRenderer({value}: Props): ReactNode {
  const configs = useMermaidConfigs();
  // Same theme for both color modes: render a single diagram
  if (configs.light.theme === configs.dark.theme) {
    return <MermaidColorMode value={value} config={configs.light} />;
  }
  return (
    <>
      <MermaidColorMode
        value={value}
        config={configs.light}
        className={styles.lightOnly}
      />
      <MermaidColorMode
        value={value}
        config={configs.dark}
        className={styles.darkOnly}
      />
    </>
  );
}

export default function Mermaid(props: Props): ReactNode {
  return (
    <Suspense fallback={null}>
      <MermaidRenderer {...props} />
    </Suspense>
  );
}
