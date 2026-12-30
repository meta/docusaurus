/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import {useDocSearchTransformSearchClient} from '../client/useDocSearchTransformSearchClient';
import type {DocSearchTransformClient} from '@docsearch/react';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({siteMetadata: {docusaurusVersion: '4.0.0'}}),
}));

describe('useDocSearchTransformSearchClient', () => {
  it('adds the Docusaurus agent to the search client', () => {
    const searchClient = {
      addAlgoliaAgent: vi.fn(),
    } as unknown as DocSearchTransformClient;
    const {result} = renderHook(() => useDocSearchTransformSearchClient({}));

    expect(result.current(searchClient)).toBe(searchClient);
    expect(searchClient.addAlgoliaAgent).toHaveBeenCalledWith(
      'docusaurus',
      '4.0.0',
    );
  });
});
