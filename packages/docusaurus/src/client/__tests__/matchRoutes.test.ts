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

    const branch = matchRoutes(routes, '/pepper/jalapeno');
    expect(branch).toHaveLength(2);
    expect(branch[0]!.route).toEqual(routes[1]);
    expect(branch[1]!.route).toEqual(routes[1]!.routes![0]);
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

      it('matches "/"', () => {
        const branch = matchRoutes(rootRoutes, '/');
        expect(branch).toHaveLength(1);
        expect(branch[0]!.route).toEqual(rootRoutes[0]);
      });

      it('returns a root match for a pathless root route', () => {
        const branch = matchRoutes(rootRoutes, '/');
        expect(branch[0]!.match).toEqual({
          path: '/',
          url: '/',
          params: {},
          isExact: true,
        });
      });
    });
  });
});
