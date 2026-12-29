/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import SearchBar from '../theme/SearchBar';
import type {
  DocSearchAskAiModalProps,
  DocSearchModalProps,
} from '@docsearch/react';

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
  DocSearchModal: ({placeholder}: DocSearchModalProps) => (
    <div role="dialog" aria-label="Keyword search">
      {placeholder}
    </div>
  ),
}));

vi.mock('@docsearch/react/askaiModal', () => ({
  DocSearchAskAiModal: ({
    placeholder,
    askAi,
    isAskAiActive,
    onAskAiToggle,
  }: DocSearchAskAiModalProps) => (
    <div role="dialog" aria-label="Ask AI">
      {placeholder}
      <output>{JSON.stringify({askAi, isAskAiActive})}</output>
      <button type="button" onClick={() => onAskAiToggle(true)}>
        Toggle Ask AI
      </button>
    </div>
  ),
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
});

describe('SearchBar modal', () => {
  afterEach(cleanup);

  it('is the keyword search modal without askAi', async () => {
    render(<SearchBar placeholder="Search placeholder" />);
    await press({key: '/'});

    expect(
      screen.getByRole('dialog', {name: 'Keyword search'}),
    ).toHaveTextContent('Search placeholder');
  });

  it('is the Ask AI modal with askAi', async () => {
    render(
      <SearchBar
        placeholder="Search placeholder"
        askAi={{agentId: 'agent', indices: ['index-1']}}
      />,
    );
    await press({key: '/'});

    expect(screen.getByRole('dialog', {name: 'Ask AI'})).toHaveTextContent(
      'Search placeholder',
    );
    const askAi = {
      agentId: 'agent',
      indices: ['index-1'],
      searchParameters: {'index-1': {}},
    };
    expect(screen.getByRole('status')).toHaveTextContent(
      JSON.stringify({askAi, isAskAiActive: false}),
    );

    fireEvent.click(screen.getByRole('button', {name: 'Toggle Ask AI'}));
    expect(screen.getByRole('status')).toHaveTextContent(
      JSON.stringify({askAi, isAskAiActive: true}),
    );
  });
});
