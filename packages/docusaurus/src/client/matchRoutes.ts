/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/*
Adapted from react-router-config v5.1.1
https://github.com/remix-run/react-router/tree/v5.3.4/packages/react-router-config
The MIT License (MIT)
Copyright (c) React Training 2016-2018
 */

import {matchPath, Router} from 'react-router-dom';
import {findMatchingRouteIndex} from './routeIndex';
import type {match as Match} from 'react-router-dom';
import type {RouteConfig, MatchedRoute} from 'react-router-config';

type Params = {[key: string]: string};

/**
 * Returns the branch of nested routes matching the pathname: the first matching
 * route of each level, like the `<Switch>` of `renderRoutes()`.
 */
export function matchRoutes<TRouteConfig extends RouteConfig = RouteConfig>(
  routes: readonly TRouteConfig[],
  pathname: string,
  branch: MatchedRoute<Params, TRouteConfig>[] = [],
): MatchedRoute<Params, TRouteConfig>[] {
  const index = findMatchingRouteIndex(routes, pathname);
  if (index >= 0) {
    const route = routes[index]!;
    branch.push({route, match: computeMatch(route, pathname, branch)!});
    if (route.routes) {
      matchRoutes(route.routes as TRouteConfig[], pathname, branch);
    }
  }
  return branch;
}

// A pathless route always matches, with the match of its parent
function computeMatch<TRouteConfig extends RouteConfig>(
  route: TRouteConfig,
  pathname: string,
  branch: MatchedRoute<Params, TRouteConfig>[],
): Match<Params> | null {
  if (route.path) {
    return matchPath<Params>(pathname, route);
  }
  if (branch.length > 0) {
    return branch[branch.length - 1]!.match;
  }
  // @ts-expect-error: computeRootMatch is not in the public types
  return Router.computeRootMatch(pathname) as Match<Params>;
}
