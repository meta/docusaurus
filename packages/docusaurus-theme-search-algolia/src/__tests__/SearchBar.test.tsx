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
import type {DocSearchProps} from '../client/types';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({
    siteConfig: {
      baseUrl: '/',
      future: {experimental_router: 'browser'},
      themeConfig: {
        algolia: {
          appId: 'app',
          apiKey: 'key',
          indices: ['index'],
          contextualSearch: false,
          searchPagePath: false,
        },
      },
    },
    siteMetadata: {docusaurusVersion: '0.0.0'},
    i18n: {currentLocale: 'en'},
  }),
}));

vi.mock('@docusaurus/plugin-content-docs/client', () => ({
  useDocsContextualSearchTags: () => [],
}));

vi.mock('@docusaurus/Head', () => ({default: () => null}));

vi.mock('@docsearch/react/modal', () => ({
  DocSearchModal: () => <div role="dialog" />,
}));

function renderSearchButton(props: Partial<DocSearchProps> = {}) {
  render(<SearchBar {...props} />);
  return screen.getByRole('button');
}

async function isModalOpenAfter(pressKey: () => void): Promise<boolean> {
  await act(async () => {
    pressKey();
    // The modal is lazy-loaded
    await vi.dynamicImportSettled();
  });
  return screen.queryByRole('dialog') !== null;
}

describe('SearchBar', () => {
  afterEach(cleanup);

  describe('keyboardShortcuts', () => {
    const shortcuts = [
      {
        name: '/',
        press: () => fireEvent.keyDown(document.body, {key: '/'}),
      },
      {
        name: 'Ctrl+K',
        press: () =>
          fireEvent.keyDown(document.body, {key: 'k', ctrlKey: true}),
      },
    ];

    const disabledShortcuts: DocSearchProps['keyboardShortcuts'] = {
      'Ctrl/Cmd+K': false,
      '/': false,
    };

    it.each(shortcuts)('opens the modal on $name by default', async (s) => {
      renderSearchButton();
      await expect(isModalOpenAfter(s.press)).resolves.toBe(true);
    });

    it.each(shortcuts)('ignores a disabled $name', async (s) => {
      renderSearchButton({keyboardShortcuts: disabledShortcuts});
      await expect(isModalOpenAfter(s.press)).resolves.toBe(false);
    });

    it('shows the shortcut on the button by default', () => {
      const button = renderSearchButton();
      expect(button).toHaveAttribute('aria-keyshortcuts', 'Control+k');
    });

    it('hides a disabled shortcut on the button', () => {
      const button = renderSearchButton({keyboardShortcuts: disabledShortcuts});
      expect(button).not.toHaveAttribute('aria-keyshortcuts');
    });
  });
});
