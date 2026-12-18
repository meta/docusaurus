/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

declare module '@docusaurus/theme-search-algolia' {
  import type {DeepPartial, Overwrite, Optional} from 'utility-types';

  import type {DocSearchProps, DocSearchIndex} from '@docsearch/react';
  import type {FacetFilters} from 'algoliasearch/lite';

  // The config after normalization (e.g. AskAI string -> object)
  // This matches DocSearch v4.3+ AskAi configuration
  export type AskAiConfig = {
    indexName: string;
    apiKey: string;
    appId: string;
    assistantId: string;
    searchParameters?: {
      facetFilters?: FacetFilters;
    };
    suggestedQuestions?: boolean;
  };

  // DocSearch props that Docusaurus exposes directly through props forwarding
  type DocusaurusDocSearchProps = Pick<
    DocSearchProps,
    | 'appId'
    | 'apiKey'
    | 'placeholder'
    | 'translations'
    | 'insights'
    | 'initialQuery'
  > & {
    // Docusaurus normalizes the AskAI config to an object
    askAi?: AskAiConfig;
  };

  export type ThemeConfigAlgolia = DocusaurusDocSearchProps & {
    indices: Array<DocSearchIndex | string>;

    // Docusaurus custom options, not coming from DocSearch
    contextualSearch: boolean;
    externalUrlRegex?: string;
    searchPagePath: string | false | null;
    replaceSearchResultPathname?: {
      from: string;
      to: string;
    };
  };

  export type ThemeConfig = {
    algolia: ThemeConfigAlgolia;
  };

  export type UserThemeConfig = {
    algolia?: Overwrite<
      DeepPartial<ThemeConfigAlgolia>,
      {
        // Required fields:
        appId: ThemeConfigAlgolia['appId'];
        apiKey: ThemeConfigAlgolia['apiKey'];
        indices: ThemeConfigAlgolia['indices'];
        // askAi also accepts a shorter string form
        askAi?:
          | string
          | Optional<AskAiConfig, 'indexName' | 'appId' | 'apiKey'>;
      }
    >;
  };
}

declare module '@theme/SearchPage' {
  import type {ReactNode} from 'react';

  export default function SearchPage(): ReactNode;
}

declare module '@theme/SearchBar' {
  import type {ReactNode} from 'react';

  export default function SearchBar(): ReactNode;
}

declare module '@theme/SearchTranslations' {
  import type {ButtonTranslations, ModalTranslations} from '@docsearch/react';

  // DocSearch types make every label optional:
  // require them all to translate them
  // aggregatedToolCallNode is not a label, it replaces the default rendering
  type AllLabels<T> = T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? {
          [K in Exclude<keyof T, 'aggregatedToolCallNode'>]-?: AllLabels<
            NonNullable<T[K]>
          >;
        }
      : T;

  export type SearchTranslations = AllLabels<{
    button: ButtonTranslations;
    modal: ModalTranslations;
  }>;

  const translations: SearchTranslations;
  export default translations;
}
