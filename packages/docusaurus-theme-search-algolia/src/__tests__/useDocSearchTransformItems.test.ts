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
    siteConfig: {baseUrl: '/', future: {}, themeConfig: {algolia: {}}},
  }),
}));

const items = [{url: 'https://example.com/docs/intro'}] as DocSearchHit[];

describe('useDocSearchTransformItems', () => {
  it('makes the item urls relative to the site by default', () => {
    const {result} = renderHook(() => useDocSearchTransformItems({}));
    expect(result.current(items)).toEqual([{url: '/docs/intro'}]);
  });

  it('uses the custom transformItems instead', () => {
    const {result} = renderHook(() =>
      useDocSearchTransformItems({transformItems: () => []}),
    );
    expect(result.current(items)).toEqual([]);
  });

  it('uses the latest transformItems', () => {
    const {result, rerender} = renderHook(useDocSearchTransformItems, {
      initialProps: {transformItems: () => items},
    });
    rerender({transformItems: () => []});
    expect(result.current(items)).toEqual([]);
  });
});
