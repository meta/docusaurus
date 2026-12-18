/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

declare module '@docusaurus/theme-search-algolia' {
  import type {DeepPartial, Overwrite, Optional} from 'utility-types';

  import type {
    DocSearchProps,
    DocSearchAskAi,
    DocSearchAITranslations,
  } from '@docsearch/react';

  // `tools` won't currently work as they require functions
  export type AskAiConfig = Omit<DocSearchAskAi, 'tools'>;

  // DocSearch props that Docusaurus exposes directly through props forwarding
  type DocusaurusDocSearchProps = Pick<
    DocSearchProps,
    | 'appId'
    | 'apiKey'
    | 'placeholder'
    | 'insights'
    | 'initialQuery'
    | 'indices'
    | 'facets'
    | 'resultBadgeKey'
  > & {
    // The DocSearchProps translations don't include the Ask AI ones
    translations?: DocSearchAITranslations;
    // Docusaurus normalizes the AskAI config to an object
    askAi?: AskAiConfig;
  };

  export type ThemeConfigAlgolia = DocusaurusDocSearchProps & {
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
        // DeepPartial would make the facet key optional
        facets?: ThemeConfigAlgolia['facets'];
        // askAi also accepts a shorter string form
        askAi?:
          | string
          | Optional<
              AskAiConfig,
              'indices' | 'appId' | 'apiKey' | 'searchParameters'
            >;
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
  import type {DocSearchAITranslations} from '@docsearch/react';

  // Using the "AI" translations type as it covers both search only and AI
  type RuntimeDocSearchAITranslations = DocSearchAITranslations & {
    modal?: {
      askAiScreen?: {
        // Used by DocSearch v5 but missing from its published types
        feedbackCancelButtonText?: string;
      };
    };
  };

  type NotRenderedKeys =
    // Not a label, it replaces the default rendering
    | 'aggregatedToolCallNode'
    // Declared by DocSearch 5.3.0 but never rendered
    | 'resultsSectionTitle'
    | 'feedbackCloseButtonTitle'
    | 'feedbackDisclaimerText';

  // TODO translate the new DocSearch v5 labels
  //  See https://github.com/meta/docusaurus/pull/13281
  type UntranslatedLabels =
    | 'askAiResultsTitle'
    | 'facets'
    | 'feedbackCancelButtonText'
    | 'feedbackDetailsPlaceholder'
    | 'feedbackPanelTitle'
    | 'feedbackSubmitButtonText'
    | 'feedbackTagIncorrect'
    | 'feedbackTagNotWhatIAsked'
    | 'feedbackTagOther'
    | 'feedbackTagSafetyOrLegal'
    | 'feedbackTagSlowOrBuggy'
    | 'feedbackTagStyleOrTone'
    | 'memoryToolResultText'
    | 'recentConversationTimestampFallback'
    | 'relatedSourcesTextPlural'
    | 'resultBadgeLabelText'
    | 'savedMemoryToolResultText'
    | 'suggestedPromptsTitleText'
    | 'threadDepthExceededMessage';

  // DocSearch types make every label optional:
  // require them all to translate them
  type AllLabels<T> = T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? {
          [
            K in Exclude<keyof T, NotRenderedKeys | UntranslatedLabels>
          ]-?: AllLabels<NonNullable<T[K]>>;
        }
      : T;

  export type SearchTranslations = AllLabels<RuntimeDocSearchAITranslations>;

  const translations: SearchTranslations;
  export default translations;
}
