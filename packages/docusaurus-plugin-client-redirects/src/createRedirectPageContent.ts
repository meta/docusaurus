/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import _ from 'lodash';
import {Eta} from 'eta';
import redirectPageTemplate from './templates/redirectPage.template.html';

const eta = new Eta();

const getCompiledRedirectPageTemplate = _.memoize(() =>
  eta.compile(redirectPageTemplate.trim()),
);

function renderRedirectPageTemplate(data: {
  toUrl: string;
  searchAnchorForwarding: boolean;
}) {
  const compiled = getCompiledRedirectPageTemplate();
  return eta.render(compiled, data);
}

// if the target url does not include ?search#anchor,
// we forward search/anchor that the redirect page receives
function searchAnchorForwarding(toUrl: string): boolean {
  const url = URL.parse(toUrl, 'https://example.com');
  if (url === null) {
    return false;
  }
  const containsSearchOrAnchor = url.search || url.hash;
  return !containsSearchOrAnchor;
}

// Like encodeURI(), but doesn't encode existing %XX escapes a second time
function encodeUrl(url: string): string {
  return encodeURI(url).replace(/%25([\da-f]{2})/gi, '%$1');
}

export default function createRedirectPageContent({
  toUrl,
}: {
  toUrl: string;
}): string {
  return renderRedirectPageTemplate({
    toUrl: encodeUrl(toUrl),
    searchAnchorForwarding: searchAnchorForwarding(toUrl),
  });
}
