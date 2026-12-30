/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import {useDocSearchTransformItems} from '../client/useDocSearchTransformItems';
import type {DocSearchHit} from '@docsearch/react';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({
    siteConfig: {
      url: 'https://example.com',
      baseUrl: '/',
      future: {},
      themeConfig: {algolia: {}},
    },
  }),
}));

const items = [
  {objectID: '1', url: 'https://example.com/docs/intro#title'},
] as DocSearchHit[];

function transform(props: Parameters<typeof useDocSearchTransformItems>[0]) {
  const {result} = renderHook(() => useDocSearchTransformItems(props));
  return result.current(items);
}

describe('useDocSearchTransformItems', () => {
  it('makes the item urls relative to the site by default', () => {
    expect(transform({})).toEqual([{objectID: '1', url: '/docs/intro#title'}]);
  });

  it('uses the custom transformItems instead', () => {
    const transformItems = (hits: DocSearchHit[]) =>
      hits.map((hit) => ({...hit, url: '/custom'}));
    expect(transform({transformItems})).toEqual([
      {objectID: '1', url: '/custom'},
    ]);
  });

  it('uses the latest transformItems', () => {
    const {result, rerender} = renderHook(useDocSearchTransformItems, {
      initialProps: {transformItems: (hits: DocSearchHit[]) => hits},
    });
    rerender({transformItems: () => []});
    expect(result.current(items)).toEqual([]);
  });
});
