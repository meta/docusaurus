/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {afterEach, describe, expect, expectTypeOf, it, vi} from 'vitest';
import type {ComponentProps, ReactNode} from 'react';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {liteClient} from 'algoliasearch/lite';
import {DocSearchModal} from '@docusaurus/theme-search-algolia/client';
import SearchBar from '@theme/SearchBar';
import type {WrapperProps} from '@docusaurus/types';
import type {DocSearchModalProps} from '@docsearch/react';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({
    siteConfig: {
      future: {},
      themeConfig: {
        algolia: {
          indices: [],
          translations: {button: {buttonText: 'Theme config text'}},
        },
      },
    },
    siteMetadata: {},
    i18n: {},
  }),
}));

vi.mock('@docusaurus/plugin-content-docs/client', () => ({
  useDocsContextualSearchTags: () => [],
}));

vi.mock('@docusaurus/Head', () => ({default: () => null}));

vi.mock('@docsearch/react/modal', () => ({
  DocSearchModal: ({transformSearchClient}: DocSearchModalProps) => {
    const client = transformSearchClient?.(liteClient('appId', 'apiKey'));
    return (
      <div role="dialog" aria-label="Keyword search">
        {client?.transporter.algoliaAgent.value}
      </div>
    );
  },
}));

vi.mock('@docsearch/react/askaiModal', () => ({
  DocSearchAskAiModal: () => <div role="dialog" aria-label="Ask AI" />,
}));

async function press(key: KeyboardEventInit) {
  await act(async () => {
    fireEvent.keyDown(document.body, key);
    // The modal is lazy-loaded
    await vi.dynamicImportSettled();
  });
}

describe('SearchBar keyboard shortcuts', () => {
  afterEach(cleanup);

  it('are enabled by default', async () => {
    render(<SearchBar />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-keyshortcuts');

    await press({key: '/'});
    expect(screen.queryByRole('dialog')).toBeInTheDocument();

    // Ctrl+K toggles the modal
    await press({key: 'k', ctrlKey: true});
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('can be disabled with the keyboardShortcuts option', async () => {
    render(<SearchBar keyboardShortcuts={{'Ctrl/Cmd+K': false, '/': false}} />);
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-keyshortcuts');

    await press({key: '/'});
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await press({key: 'k', ctrlKey: true});
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('SearchBar props', () => {
  afterEach(cleanup);

  it('default to the theme config', () => {
    render(<SearchBar />);
    expect(screen.getByRole('button')).toHaveTextContent('Theme config text');
  });

  it('override the theme config', () => {
    render(<SearchBar translations={{button: {buttonText: 'Prop text'}}} />);
    expect(screen.getByRole('button')).toHaveTextContent('Prop text');
  });

  it('are accepted by a swizzle wrapper', () => {
    function SearchBarWrapper(props: WrapperProps<typeof SearchBar>) {
      return <SearchBar {...props} />;
    }
    render(
      <SearchBarWrapper translations={{button: {buttonText: 'Prop text'}}} />,
    );
    expect(screen.getByRole('button')).toHaveTextContent('Prop text');
  });
});

describe('@theme/SearchBar type', () => {
  // The classic and Algolia themes both declare the @theme/SearchBar module.
  // If one declares it without props, swizzle wrappers can lose their props
  // See https://github.com/meta/docusaurus/pull/13383
  it('has props in the declarations of both themes', () => {
    type SearchBarWithoutProps = () => ReactNode;
    expectTypeOf(SearchBar).not.toExtend<SearchBarWithoutProps>();
  });
});

describe('SearchBar modal', () => {
  afterEach(cleanup);

  it('rejects the Docusaurus options, unknown to DocSearch', () => {
    const modalProps = {} as ComponentProps<typeof DocSearchModal>;
    const options = {externalUrlRegex: 'regex'};
    // @ts-expect-error: externalUrlRegex is a Docusaurus option
    expect(<DocSearchModal {...modalProps} {...options} />).toBeDefined();
  });

  it('is the keyword search modal without askAi', async () => {
    render(<SearchBar />);
    await press({key: '/'});
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Keyword search');
  });

  it('is the Ask AI modal with askAi', async () => {
    render(<SearchBar askAi={{agentId: 'agent'}} />);
    await press({key: '/'});
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Ask AI');
  });

  it('reuses the same container, first in the body, when reopened', async () => {
    render(<SearchBar />);
    await press({key: '/'});
    const container = document.body.firstElementChild;
    expect(container).toContainElement(screen.getByRole('dialog'));

    await press({key: 'k', ctrlKey: true});
    await press({key: '/'});
    expect(document.body.firstElementChild).toBe(container);
    expect(container).toContainElement(screen.getByRole('dialog'));
  });

  it('leaves nothing in the body when unmounted while open', async () => {
    const {container, unmount} = render(<SearchBar />);
    await press({key: '/'});
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    unmount();
    expect([...document.body.children]).toEqual([container]);
  });

  it('keeps the Docusaurus agent with a custom transformSearchClient', async () => {
    render(<SearchBar transformSearchClient={(client) => client} />);
    await press({key: '/'});
    expect(screen.getByRole('dialog')).toHaveTextContent('docusaurus');
  });
});
