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
    | 'indexName'
    | 'indices'
    | 'placeholder'
    | 'translations'
    | 'searchParameters'
    | 'insights'
    | 'initialQuery'
  > & {
    // Docusaurus normalizes the AskAI config to an object
    askAi?: AskAiConfig;
  };

  export type ThemeConfigAlgolia = DocusaurusDocSearchProps & {
    // The name of the first index
    indexName: string;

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

  type UserAlgoliaConfig = Overwrite<
    DeepPartial<
      Omit<ThemeConfigAlgolia, 'indexName' | 'searchParameters' | 'indices'>
    >,
    {
      // Required fields:
      appId: ThemeConfigAlgolia['appId'];
      apiKey: ThemeConfigAlgolia['apiKey'];
      // askAi also accepts a shorter string form
      askAi?: string | Optional<AskAiConfig, 'indexName' | 'appId' | 'apiKey'>;
    }
  > &
    // Single index shorthand, or multiple indices (exclusive)
    (
      | {
          indexName: string;
          searchParameters?: DocSearchIndex['searchParameters'];
          indices?: never;
        }
      | {
          indices: Array<DocSearchIndex | string>;
          indexName?: never;
          searchParameters?: never;
        }
    );

  export type UserThemeConfig = {
    algolia?: UserAlgoliaConfig;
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
  import type {DocSearchTranslations} from '@docsearch/react';

  const translations: DocSearchTranslations;
  export default translations;
}
