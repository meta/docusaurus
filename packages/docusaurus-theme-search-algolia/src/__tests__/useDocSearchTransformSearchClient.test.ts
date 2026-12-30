/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import {liteClient} from 'algoliasearch/lite';
import {useDocSearchTransformSearchClient} from '../client/useDocSearchTransformSearchClient';

vi.mock('@docusaurus/useDocusaurusContext', () => ({
  default: () => ({siteMetadata: {docusaurusVersion: '4.0.0'}}),
}));

describe('useDocSearchTransformSearchClient', () => {
  it('adds the Docusaurus agent', () => {
    const {result} = renderHook(() => useDocSearchTransformSearchClient({}));
    const searchClient = result.current(liteClient('appId', 'apiKey'));
    expect(searchClient.transporter.algoliaAgent.value).toContain(
      'docusaurus (4.0.0)',
    );
  });

  it('adds the Docusaurus agent before the custom transformSearchClient', () => {
    const {result} = renderHook(() =>
      useDocSearchTransformSearchClient({
        transformSearchClient: (searchClient) => {
          searchClient.addAlgoliaAgent('custom');
          return searchClient;
        },
      }),
    );
    const searchClient = result.current(liteClient('appId', 'apiKey'));
    expect(searchClient.transporter.algoliaAgent.value).toContain(
      'docusaurus (4.0.0); custom',
    );
  });
});
