/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

declare module '@docusaurus/theme-search-algolia' {
  import type {DeepPartial, Overwrite} from 'utility-types';

  import type {DocSearchAIProps, DocSearchAskAi} from '@docsearch/react';

  // `tools` won't currently work as they require functions
  export type AskAiConfig = Omit<DocSearchAskAi, 'tools'>;

  export type ThemeConfigAlgolia = Omit<
    DocSearchAIProps,
    // Declared below
    | 'askAi'
    // Lost when the theme config is serialized: only work as SearchBar props
    | 'footerAction'
    | 'getMissingResultsUrl'
    | 'hitComponent'
    | 'interceptAskAiEvent'
    | 'navigator'
    | 'portalContainer'
    | 'resultsFooterComponent'
    | 'transformItems'
    | 'transformSearchClient'
    // Replaces the color mode of the whole site while the modal is open
    | 'theme'
  > & {
    // Docusaurus normalizes the AskAI config to an object
    askAi?: AskAiConfig;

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
        facets?: ThemeConfigAlgolia['facets'];
        // askAi also accepts a shorter string form
        askAi?: string | AskAiConfig;
        replaceSearchResultPathname?: {
          from: string | RegExp;
          to: string;
        };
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
  import type {SearchBarProps} from '@docusaurus/theme-search-algolia/client';

  export interface Props extends SearchBarProps {}

  export default function SearchBar(props: Props): ReactNode;
}

declare module '@theme/SearchBar/Button' {
  import type {ReactNode, Ref} from 'react';
  import type {ResolvedSearchBarProps} from '@docusaurus/theme-search-algolia/client';

  export interface Props extends Pick<
    ResolvedSearchBarProps,
    'translations' | 'keyboardShortcuts'
  > {
    readonly ref: Ref<HTMLButtonElement>;
    readonly onPreload: () => void;
    readonly onClick: () => void;
  }

  export default function SearchBarButton(props: Props): ReactNode;
}

declare module '@theme/SearchBar/Metadata' {
  import type {ReactNode} from 'react';

  export interface Props {
    readonly appId: string;
  }

  export default function SearchBarMetadata(props: Props): ReactNode;
}

declare module '@theme/SearchBar/Modal' {
  import type {ReactNode} from 'react';
  import type {AskAiConfig} from '@docusaurus/theme-search-algolia';
  import type {ResolvedSearchBarProps} from '@docusaurus/theme-search-algolia/client';

  export interface Props extends Omit<ResolvedSearchBarProps, 'askAi'> {
    readonly onClose: () => void;
    readonly askAi: AskAiConfig | undefined;
    readonly isAskAiActive: boolean;
    readonly onAskAiToggle: (active: boolean) => void;
  }

  export default function SearchBarModal(props: Props): ReactNode;
}

declare module '@theme/SearchBar/Modal/Hit' {
  import type {ReactElement} from 'react';
  import type {HitComponentProps} from '@docsearch/react';

  export interface Props extends HitComponentProps {}

  export default function SearchBarModalHit(props: Props): ReactElement;
}

declare module '@theme/SearchBar/Modal/ResultsFooter' {
  import type {ReactNode} from 'react';
  import type {AutocompleteState} from '@algolia/autocomplete-core';
  import type {InternalDocSearchHit} from '@docsearch/react';

  export interface Props {
    readonly state: AutocompleteState<InternalDocSearchHit>;
    readonly onClose: () => void;
  }

  export default function SearchBarModalResultsFooter(props: Props): ReactNode;
}

declare module '@theme/SearchTranslations' {
  import type {DocSearchAITranslations} from '@docsearch/react';

  type NotRenderedKeys =
    // Not a label, it replaces the default rendering
    | 'aggregatedToolCallNode'
    // Declared by DocSearch 5.3.0 but never rendered
    | 'resultsSectionTitle'
    | 'feedbackCloseButtonTitle'
    | 'feedbackDisclaimerText';

  // DocSearch types make every label optional:
  // require them all to translate them
  type AllLabels<T> = T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? {
          [K in Exclude<keyof T, NotRenderedKeys>]-?: AllLabels<
            NonNullable<T[K]>
          >;
        }
      : T;

  // Using the "AI" translations type as it covers both search only and AI
  export type SearchTranslations = AllLabels<DocSearchAITranslations>;

  const translations: SearchTranslations;
  export default translations;
}
