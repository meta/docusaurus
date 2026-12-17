/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Types for the MDX content mapper only (tsconfig.mdx.json)
// See https://github.com/meta/docusaurus/pull/13300

import type {MDXComponentsObject} from '@theme/MDXComponents';
import type {Props as TOCInlineProps} from '@theme/TOCInline';
import type Code from '@theme/MDXComponents/Code';
import type Highlight from '@site/src/components/Highlight';
import type TweetQuote from '@site/src/components/TweetQuote';

// The index signature would accept any undefined component
type WithoutIndexSignature<T> = {
  [K in keyof T as string extends K ? never : K]: T[K];
};

// Matches src/theme/MDXComponents.tsx
type WebsiteMDXComponents = WithoutIndexSignature<MDXComponentsObject> & {
  readonly Code: typeof Code;
  readonly Highlight: typeof Highlight;
  readonly TweetQuote: typeof TweetQuote;
};

export function useMDXComponents(): WebsiteMDXComponents;

declare global {
  // Exported by the Docusaurus TOC remark plugin
  const toc: TOCInlineProps['toc'];
}
