/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Adapted from the react-router-config v5.1.1 tests
// https://github.com/remix-run/react-router/tree/v5.3.4/packages/react-router-config/modules/__tests__

import {describe, expect, it} from 'vitest';
import {matchRoutes} from '../matchRoutes';
import type {RouteConfig} from 'react-router-config';

describe('matchRoutes', () => {
  it('finds matched routes', () => {
    const routes: RouteConfig[] = [
      {path: '/', exact: true},
      {
        path: '/pepper',
        routes: [
          {
            path: '/pepper/:type',
            routes: [{path: '/pepper/:type/scoville'}],
          },
        ],
      },
      {path: undefined, routes: [{path: '/ghost'}]},
    ];

    const branch = matchRoutes(routes, '/pepper/jalapeno/scoville');
    expect(branch).toHaveLength(3);
    expect(branch[0]!.route).toEqual(routes[1]);
    expect(branch[1]!.route).toEqual(routes[1]!.routes![0]);
    expect(branch[2]!.route).toEqual(routes[1]!.routes![0]!.routes![0]);

    expect(matchRoutes(routes, '/pepper/jalapeno')).toEqual([]);
  });

  it('stops matching after finding the first match, like <Switch>', () => {
    const routes: RouteConfig[] = [{path: '/static'}, {path: '/:dynamic'}];
    const branch = matchRoutes(routes, '/static');
    expect(branch).toHaveLength(1);
    expect(branch[0]!.route).toEqual(routes[0]);
  });

  describe('pathless routes', () => {
    const routes: RouteConfig[] = [
      {
        path: '/',
        routes: [{path: undefined, routes: [{path: '/habanero'}]}],
      },
    ];

    it('matches child paths', () => {
      const branch = matchRoutes(routes, '/habanero');
      expect(branch).toHaveLength(3);
      expect(branch[0]!.route).toEqual(routes[0]);
      expect(branch[1]!.route).toEqual(routes[0]!.routes![0]);
      expect(branch[2]!.route).toEqual(routes[0]!.routes![0]!.routes![0]);
    });

    it('returns the parent match', () => {
      const branch = matchRoutes(routes, '/habanero');
      expect(branch).toHaveLength(3);
      expect(branch[1]!.match).toBe(branch[0]!.match);
    });

    describe('at the root', () => {
      const rootRoutes: RouteConfig[] = [
        {path: undefined, routes: [{path: '/anaheim'}]},
      ];

      it('does not match "/" without a matching child', () => {
        expect(matchRoutes(rootRoutes, '/')).toEqual([]);
      });

      it('returns a root match for a pathless root route', () => {
        const branch = matchRoutes(rootRoutes, '/anaheim');
        expect(branch).toHaveLength(2);
        expect(branch[0]!.match).toEqual({
          path: '/',
          url: '/',
          params: {},
          isExact: false,
        });
      });
    });
  });

  describe('parent routes without a matching child', () => {
    function matchedRoutes(routes: RouteConfig[], pathname: string) {
      return matchRoutes(routes, pathname).map(({route}) => route);
    }

    const notFound: RouteConfig = {path: '*'};

    it('are skipped for the next parent with the same path', () => {
      const child1 = {path: '/page1', exact: true};
      const child2 = {path: '/page2', exact: true};
      const parent1 = {path: '/', routes: [child1]};
      const parent2 = {path: '/', routes: [child2]};
      const routes = [parent1, parent2, notFound];

      expect(matchedRoutes(routes, '/page1')).toEqual([parent1, child1]);
      expect(matchedRoutes(routes, '/page2')).toEqual([parent2, child2]);
      expect(matchedRoutes(routes, '/unknown')).toEqual([notFound]);
    });

    it('are skipped when a nested parent has no matching child', () => {
      const doc = {path: '/docs/doc', exact: true};
      const tag = {path: '/docs/:tag', exact: true};
      const version = {path: '/docs', routes: [doc]};
      const root = {path: '/docs', routes: [version, tag]};
      const routes = [root, notFound];

      expect(matchedRoutes(routes, '/docs/doc')).toEqual([root, version, doc]);
      expect(matchedRoutes(routes, '/docs/other')).toEqual([root, tag]);
      expect(matchedRoutes(routes, '/docs/a/b')).toEqual([notFound]);
    });

    it('are skipped when exact', () => {
      const parent = {
        path: '/blog',
        exact: true,
        routes: [{path: '/blog/post', exact: true}],
      };
      const page = {path: '/blog', exact: true};

      expect(matchedRoutes([parent, page], '/blog')).toEqual([page]);
    });

    it('are skipped when they have no children', () => {
      const routes = [{path: '/blog', routes: []}, notFound];

      expect(matchedRoutes(routes, '/blog')).toEqual([notFound]);
    });
  });
});
