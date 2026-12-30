/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {matchPath} from 'react-router-dom';
import {findMatchingRouteIndex} from '../routeIndex';
import type {RouteConfig} from 'react-router-config';

function expectedIndex(routes: RouteConfig[], pathname: string): number {
  return routes.findIndex(
    (route) =>
      (!route.path || matchPath(pathname, route) !== null) &&
      (!route.routes || expectedIndex(route.routes, pathname) >= 0),
  );
}

// Deterministic pseudo-random generator, to compare against react-router on
// many route lists without flakiness
function createRandom(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state % max;
  };
}

const segments = ['docs', 'Docs', 'api', 'intro', 'a.b', 'x-y', 'été', 'K'];
const specialPaths = [
  '/',
  '',
  '/docs/:id',
  '/docs/*',
  '*',
  '/docs/(intro|api)',
  '/docs/intro?',
  '/docs//',
  '/docs/intro//',
];

function randomPath(random: (max: number) => number): string {
  const parts = Array.from(
    {length: 1 + random(3)},
    () => segments[random(segments.length)]!,
  );
  return `/${parts.join('/')}${random(4) === 0 ? '/' : ''}`;
}

function randomRoutes(
  random: (max: number) => number,
  maxDepth = 2,
): RouteConfig[] {
  return Array.from({length: 1 + random(12)}, () => {
    const kind = random(10);
    const route: RouteConfig = {
      path:
        kind === 0
          ? specialPaths[random(specialPaths.length)]!
          : randomPath(random),
      exact: random(4) !== 0,
    };
    if (kind === 1) {
      delete route.path;
    }
    if (kind === 2) {
      route.strict = true;
    }
    if (kind === 3) {
      route.sensitive = true;
    }
    if (maxDepth > 0 && random(3) === 0) {
      route.path = ['/', '/docs', '/docs/:id', undefined][random(4)];
      route.exact = random(4) === 0;
      route.routes = random(8) === 0 ? [] : randomRoutes(random, maxDepth - 1);
    }
    return route;
  });
}

describe('findMatchingRouteIndex', () => {
  it('finds static routes ignoring case and trailing slash', () => {
    const routes: RouteConfig[] = [
      {path: '/docs/intro', exact: true},
      {path: '/docs/api/', exact: true},
      {path: '/', exact: true},
    ];
    expect(findMatchingRouteIndex(routes, '/docs/intro')).toBe(0);
    expect(findMatchingRouteIndex(routes, '/docs/intro/')).toBe(0);
    expect(findMatchingRouteIndex(routes, '/DOCS/Intro')).toBe(0);
    expect(findMatchingRouteIndex(routes, '/docs/api')).toBe(1);
    expect(findMatchingRouteIndex(routes, '/')).toBe(2);
    expect(findMatchingRouteIndex(routes, '')).toBe(2);
    expect(findMatchingRouteIndex(routes, '/docs/intro//')).toBe(-1);
    expect(findMatchingRouteIndex(routes, '/docs')).toBe(-1);
  });

  it('keeps the first match when a dynamic route comes first', () => {
    const routes: RouteConfig[] = [
      {path: '/docs/intro', exact: true},
      {path: '/docs/:id', exact: true},
      {path: '/docs/api', exact: true},
      {path: '/docs'},
    ];
    expect(findMatchingRouteIndex(routes, '/docs/intro')).toBe(0);
    expect(findMatchingRouteIndex(routes, '/docs/api')).toBe(1);
    expect(findMatchingRouteIndex(routes, '/docs/other/page')).toBe(3);
    expect(findMatchingRouteIndex(routes, '/blog')).toBe(-1);
  });

  it('does not fold non-ASCII pathnames into ASCII routes', () => {
    const routes: RouteConfig[] = [{path: '/k', exact: true}];
    // Kelvin sign: lowercases to "k" but react-router does not match it
    expect(findMatchingRouteIndex(routes, '/K')).toBe(
      expectedIndex(routes, '/K'),
    );
  });

  it('finds the same route as a full scan on generated route lists', () => {
    const random = createRandom(42);
    for (let i = 0; i < 2000; i += 1) {
      const routes = randomRoutes(random);
      const pathnames = [
        ...routes.map((route) => route.path as string | undefined),
        ...Array.from({length: 6}, () => randomPath(random)),
        '/',
        '',
        '/docs/intro//',
        '/K',
      ].filter((pathname) => typeof pathname === 'string');
      for (const pathname of pathnames) {
        for (const candidate of [
          pathname,
          pathname.toUpperCase(),
          `${pathname}/`,
        ]) {
          expect({
            routes,
            candidate,
            index: findMatchingRouteIndex(routes, candidate),
          }).toEqual({
            routes,
            candidate,
            index: expectedIndex(routes, candidate),
          });
        }
      }
    }
  });
});
