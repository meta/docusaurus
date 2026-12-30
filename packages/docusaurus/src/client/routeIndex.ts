/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {matchPath} from 'react-router-dom';
import type {RouteConfig} from 'react-router-config';

type RouteIndex = {
  // Normalized path -> index of the first static leaf route with that path
  staticRoutes: Map<string, number>;
  // Indexes of the parent routes, and of the routes that need a real matchPath()
  // call, in order
  dynamicRoutes: number[];
};

const routeIndexes = new WeakMap<readonly RouteConfig[], RouteIndex>();

// Non-ASCII chars, or chars that path-to-regexp v1 doesn't treat literally.
// Paths ending with 2 slashes are excluded too: path-to-regexp only makes the
// last slash optional
const NonStaticPathRegex = /[^\x20-\x7e]|[:*?+()[\]{}\\]|\/\/$/;

// eslint-disable-next-line no-control-regex
const AsciiRegex = /^[\x00-\x7f]*$/;

// A static route is matched by react-router with a case-insensitive regexp
// allowing one optional trailing slash, which is what this key encodes.
function toStaticKey(path: string): string {
  return (path.endsWith('/') ? path.slice(0, -1) : path).toLowerCase();
}

function isStaticLeafRoute(route: RouteConfig): boolean {
  return (
    !route.routes &&
    typeof route.path === 'string' &&
    route.path !== '' &&
    route.exact === true &&
    !route.strict &&
    !route.sensitive &&
    !NonStaticPathRegex.test(route.path)
  );
}

function getRouteIndex(routes: readonly RouteConfig[]): RouteIndex {
  let routeIndex = routeIndexes.get(routes);
  if (!routeIndex) {
    routeIndex = {staticRoutes: new Map(), dynamicRoutes: []};
    for (let i = 0; i < routes.length; i += 1) {
      const route = routes[i]!;
      if (isStaticLeafRoute(route)) {
        const key = toStaticKey(route.path as string);
        if (!routeIndex.staticRoutes.has(key)) {
          routeIndex.staticRoutes.set(key, i);
        }
      } else {
        routeIndex.dynamicRoutes.push(i);
      }
    }
    routeIndexes.set(routes, routeIndex);
  }
  return routeIndex;
}

/**
 * Returns the index of the first route matching the pathname, or -1.
 * Same result as `routes.findIndex(r => isMatchingRoute(r, pathname))`, without
 * scanning static routes one by one.
 */
export function findMatchingRouteIndex(
  routes: readonly RouteConfig[],
  pathname: string,
): number {
  const {staticRoutes, dynamicRoutes} = getRouteIndex(routes);
  // The regexp of an ASCII static route can't match a non-ASCII pathname, but
  // toLowerCase() could fold one into an ASCII key (Kelvin sign -> "k")
  const staticMatch = AsciiRegex.test(pathname)
    ? staticRoutes.get(toStaticKey(pathname))
    : undefined;
  for (const i of dynamicRoutes) {
    if (staticMatch !== undefined && i > staticMatch) {
      break;
    }
    if (isMatchingRoute(routes[i]!, pathname)) {
      return i;
    }
  }
  return staticMatch ?? -1;
}

// Unlike in react-router-config, a parent route only matches if one of its
// descendants does. Otherwise, it would hide its next siblings and the 404 route
// See https://github.com/meta/docusaurus/issues/5651
function isMatchingRoute(route: RouteConfig, pathname: string): boolean {
  const isMatchingPath = !route.path || matchPath(pathname, route) !== null;
  return (
    isMatchingPath &&
    (!route.routes || findMatchingRouteIndex(route.routes, pathname) >= 0)
  );
}
