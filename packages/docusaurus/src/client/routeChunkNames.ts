/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import flat from './flat';
import type {RouteChunkNames} from '@docusaurus/types';

/**
 * Groups the chunk names of all the routes by route path: several routes can
 * share the same path.
 */
export function groupChunkNamesByRoutePath(
  routesChunkNames: RouteChunkNames,
): Map<string, string[]> {
  const chunkNamesByRoutePath = new Map<string, string[]>();
  for (const [routeNameWithHash, routeChunks] of Object.entries(
    routesChunkNames,
  )) {
    const routePath = removeRouteHash(routeNameWithHash);
    const chunkNames = chunkNamesByRoutePath.get(routePath) ?? [];
    chunkNames.push(...Object.values(flat(routeChunks)));
    chunkNamesByRoutePath.set(routePath, chunkNames);
  }
  return chunkNamesByRoutePath;
}

// Remove the last part containing the route hash
// input: /blog/2018/12/14/Happy-First-Birthday-Slash-fe9
// output: /blog/2018/12/14/Happy-First-Birthday-Slash
function removeRouteHash(routeNameWithHash: string): string {
  return routeNameWithHash.replace(/-[^-]+$/, '');
}
