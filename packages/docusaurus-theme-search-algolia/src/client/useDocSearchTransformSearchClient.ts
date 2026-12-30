/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useCallback} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type {SearchBarProps} from './types';
import type {
  DocSearchModalProps,
  DocSearchTransformClient,
} from '@docsearch/react';

type TransformSearchClient = NonNullable<
  DocSearchModalProps['transformSearchClient']
>;

export function useDocSearchTransformSearchClient({
  transformSearchClient,
}: Pick<SearchBarProps, 'transformSearchClient'>): TransformSearchClient {
  const {
    siteMetadata: {docusaurusVersion},
  } = useDocusaurusContext();
  return useCallback(
    (searchClient: DocSearchTransformClient) => {
      searchClient.addAlgoliaAgent('docusaurus', docusaurusVersion);
      return transformSearchClient
        ? transformSearchClient(searchClient)
        : searchClient;
    },
    [docusaurusVersion, transformSearchClient],
  );
}
