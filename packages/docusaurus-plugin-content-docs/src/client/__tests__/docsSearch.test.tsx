/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import {renderHook} from '@testing-library/react';
import {StaticRouter} from 'react-router-dom';
import {Context} from '@docusaurus/core/src/client/docusaurusContext';
import {useDocsContextualSearchTags} from '../docsSearch';
import {DocsPreferredVersionContextProvider} from '../docsPreferredVersion';
import type {GlobalPluginData, GlobalVersion} from '../index';
import type {DocusaurusContext} from '@docusaurus/types';

function testVersion(name: string, data?: Partial<GlobalVersion>) {
  return {name, path: `/docs/${name}`, isLast: false, ...data} as GlobalVersion;
}

function testPluginData(path: string, versions: GlobalVersion[]) {
  return {path, versions} as GlobalPluginData;
}

const docusaurusContext = {
  siteConfig: {themeConfig: {docs: {versionPersistence: 'none'}}},
  globalData: {
    'docusaurus-plugin-content-docs': {
      default: testPluginData('/docs', [
        testVersion('current', {path: '/docs/next'}),
        testVersion('2.0.0', {path: '/docs', isLast: true}),
        testVersion('1.0.0'),
      ]),
      community: testPluginData('/community', [
        testVersion('current', {path: '/community', isLast: true}),
      ]),
    },
  },
} as unknown as DocusaurusContext;

function renderUseDocsContextualSearchTags(location: string) {
  return renderHook(() => useDocsContextualSearchTags(), {
    wrapper: ({children}) => (
      <StaticRouter location={location}>
        <Context value={docusaurusContext}>
          <DocsPreferredVersionContextProvider>
            {children}
          </DocsPreferredVersionContextProvider>
        </Context>
      </StaticRouter>
    ),
  });
}

describe('useDocsContextualSearchTags', () => {
  it('returns the tags of the latest versions outside of docs', () => {
    expect(renderUseDocsContextualSearchTags('/blog').result.current).toEqual([
      'docs-default-2.0.0',
      'docs-community-current',
    ]);
  });

  it('returns the tag of the active version', () => {
    expect(
      renderUseDocsContextualSearchTags('/docs/1.0.0/intro').result.current,
    ).toEqual(['docs-default-1.0.0', 'docs-community-current']);
  });

  it('returns the same tags on each render', () => {
    const {result, rerender} =
      renderUseDocsContextualSearchTags('/docs/1.0.0/intro');
    const firstRenderTags = result.current;

    rerender();

    expect(result.current).toBe(firstRenderTags);
  });
});
