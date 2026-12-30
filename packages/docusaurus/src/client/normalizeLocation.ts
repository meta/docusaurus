/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {matchRoutes} from 'react-router-config';
import routes from '@generated/routes';
import {removeTrailingSlash} from '@docusaurus/utils-common';
import type {Location} from 'history';

// Memoize previously normalized pathnames.
const pathnames = new Map<string, string>();

function matchesExactRoute(pathname: string): boolean {
  return matchRoutes(routes, pathname).some(({route}) => route.exact === true);
}

function computeNormalizedPathname(pathname: string): string {
  // If the location was registered with an `.html` extension, we don't strip it
  // away, or it will render to a 404 page.
  if (matchesExactRoute(pathname)) {
    return pathname;
  }
  // Static hosts also serve /page.html at /page, and some of them at /page/
  const htmlPathname = `${removeTrailingSlash(pathname)}.html`;
  if (matchesExactRoute(htmlPathname)) {
    return htmlPathname;
  }
  return pathname.trim().replace(/(?:\/index)?\.html$/, '') || '/';
}

function normalizePathname(pathname: string): string {
  let normalizedPathname = pathnames.get(pathname);
  if (normalizedPathname === undefined) {
    normalizedPathname = computeNormalizedPathname(pathname);
    pathnames.set(pathname, normalizedPathname);
  }
  return normalizedPathname;
}

export default function normalizeLocation<T extends Location>(location: T): T {
  return {
    ...location,
    pathname: normalizePathname(location.pathname),
  };
}

// The router decodes the browser pathname before App normalizes it. Encode it
// back for preload(), which decodes again and throws on /100%25 if not encoded
export function normalizeBrowserPathname(browserPathname: string): string {
  const routerPathname = decodeURI(browserPathname);
  return encodeURI(normalizePathname(routerPathname));
}
