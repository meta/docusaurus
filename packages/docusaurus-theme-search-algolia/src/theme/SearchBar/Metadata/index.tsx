/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import Head from '@docusaurus/Head';
import {useSearchBar} from '@docusaurus/theme-search-algolia/client';

export default function SearchBarMetadata(): ReactNode {
  const {props} = useSearchBar();
  return (
    <Head>
      {/* This hints the browser that the website will load data from Algolia,
      and allows it to preconnect to the DocSearch cluster. It makes the first
      query faster, especially on mobile. */}
      <link
        rel="preconnect"
        href={`https://${props.appId}-dsn.algolia.net`}
        crossOrigin="anonymous"
      />
    </Head>
  );
}
