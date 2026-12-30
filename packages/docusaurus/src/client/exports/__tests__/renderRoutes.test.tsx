/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom

// Adapted from the react-router-config v5.1.1 tests
// https://github.com/remix-run/react-router/tree/v5.3.4/packages/react-router-config/modules/__tests__

import {beforeEach, describe, expect, it} from 'vitest';
import {StrictMode, useEffect, type ReactNode} from 'react';
import {renderToString} from 'react-dom/server';
import {act, render} from '@testing-library/react';
import {fromPartial} from '@total-typescript/shoehorn';
import {MemoryRouter, StaticRouter, useHistory} from 'react-router-dom';
import renderRoutes from '../renderRoutes';
import {matchRoutes} from '../../matchRoutes';
import type {match as Match} from 'react-router-dom';
import type {RouteConfig, RouteConfigComponentProps} from 'react-router-config';

function renderToStringStrict(element: ReactNode) {
  return renderToString(<StrictMode>{element}</StrictMode>);
}

function renderAtLocation(
  location: string,
  routes: RouteConfig[],
  extraProps?: {[propName: string]: unknown},
) {
  renderToStringStrict(
    <StaticRouter location={location} context={{}}>
      {renderRoutes(routes, extraProps)}
    </StaticRouter>,
  );
}

describe('renderRoutes', () => {
  let renderedRoutes: RouteConfig[];
  let renderedExtraProps: {[propName: string]: unknown}[];

  function Comp({
    route,
    history,
    location,
    match,
    staticContext,
    ...extraProps
  }: RouteConfigComponentProps) {
    renderedRoutes.push(route!);
    renderedExtraProps.push(extraProps);
    return renderRoutes(route!.routes);
  }

  beforeEach(() => {
    renderedRoutes = [];
    renderedExtraProps = [];
  });

  it('renders pathless routes', () => {
    const routeToMatch = {component: Comp};

    renderAtLocation('/path', [routeToMatch]);

    expect(renderedRoutes).toEqual([routeToMatch]);
  });

  it('passes extraProps to the component rendered by a pathless route', () => {
    const extraProps = {anExtraProp: 'anExtraPropValue'};

    renderAtLocation('/path', [{component: Comp}], extraProps);

    expect(renderedExtraProps).toEqual([extraProps]);
  });

  it('passes extraProps to the component rendered by a matched route', () => {
    const routes = [{component: Comp, path: '/'}, {component: Comp}];
    const extraProps = {anExtraProp: 'anExtraPropValue'};

    renderAtLocation('/', routes, extraProps);

    expect(renderedExtraProps).toEqual([extraProps]);
  });

  describe('Switch usage', () => {
    it('renders the first matched route', () => {
      const routeToMatch = {component: Comp, path: '/'};

      renderAtLocation('/', [routeToMatch, {component: Comp}]);

      expect(renderedRoutes).toEqual([routeToMatch]);
    });

    it('renders the first matched route in nested routes', () => {
      const childRouteToMatch = {component: Comp, path: '/'};
      const routeToMatch = {
        component: Comp,
        path: '/',
        routes: [childRouteToMatch, {component: Comp}],
      };

      renderAtLocation('/', [routeToMatch, {component: Comp}]);

      expect(renderedRoutes).toEqual([routeToMatch, childRouteToMatch]);
    });

    it('does not remount a <Route>', () => {
      let mountCount = 0;
      let navigate: (path: string) => void = () => {};

      function Navigator() {
        const history = useHistory();
        navigate = (path) => act(() => history.push(path));
        return null;
      }

      function App({route}: RouteConfigComponentProps) {
        return renderRoutes(route!.routes);
      }

      function MountCounter() {
        useEffect(() => {
          mountCount += 1;
        }, []);
        return <div />;
      }

      const routes = [
        {
          path: '/',
          component: App,
          routes: [
            {path: '/one', component: MountCounter, key: 'comp'},
            {path: '/two', component: MountCounter, key: 'comp'},
            {path: '/three', component: MountCounter},
          ],
        },
      ];

      // Not in StrictMode: it simulates a remount of every component
      render(
        <MemoryRouter initialEntries={['/one']}>
          <Navigator />
          {renderRoutes(routes)}
        </MemoryRouter>,
      );
      expect(mountCount).toBe(1);

      navigate('/one');
      expect(mountCount).toBe(1);

      navigate('/two');
      expect(mountCount).toBe(1);

      navigate('/three');
      expect(mountCount).toBe(2);
    });

    it('passes props to Switch', () => {
      function App({route}: RouteConfigComponentProps) {
        return renderRoutes(route!.routes);
      }
      const routeToMatch = {component: Comp, path: '/one'};
      const routes = [{path: '/', component: App, routes: [routeToMatch]}];

      renderToStringStrict(
        <StaticRouter location="/two" context={{}}>
          {renderRoutes(
            routes,
            {},
            {location: fromPartial({pathname: '/one'})},
          )}
        </StaticRouter>,
      );

      expect(renderedRoutes).toEqual([routeToMatch]);
    });
  });

  describe('routes with exact', () => {
    it('renders the exact route', () => {
      const routeToMatch = {
        component: Comp,
        path: '/path/child',
        exact: true,
        routes: [{component: Comp}],
      };
      const routes = [
        {component: Comp, path: '/path', exact: true},
        routeToMatch,
      ];

      renderAtLocation('/path/child', routes);

      expect(renderedRoutes).toEqual([routeToMatch, {component: Comp}]);
    });

    it('skips exact route and does not render it and any of its child routes', () => {
      const routes = [
        {
          component: Comp,
          path: '/path',
          exact: true,
          routes: [{component: Comp}, {component: Comp}],
        },
      ];

      renderAtLocation('/path/child', routes);
      renderAtLocation('/', routes);

      expect(renderedRoutes).toEqual([]);
    });

    it('renders the matched exact route but not its child routes if they do not match', () => {
      const shouldRender = {component: Comp};
      const routes = [
        {
          component: Comp,
          path: '/path',
          exact: true,
          routes: [
            {component: Comp, path: '/path/child', exact: true},
            shouldRender,
          ],
        },
      ];

      renderAtLocation('/path/child/grandchild', routes);
      renderAtLocation('/path', routes);

      expect(renderedRoutes).toEqual([routes[0], shouldRender]);
    });
  });

  describe('routes with exact + strict', () => {
    it('renders the exact strict route', () => {
      const routeToMatch = {
        component: Comp,
        path: '/path/',
        exact: true,
        strict: true,
      };
      const routes = [
        {component: Comp, path: '/path', exact: true, strict: true},
        routeToMatch,
      ];

      renderAtLocation('/path/', routes);

      expect(renderedRoutes).toEqual([routeToMatch]);
    });

    it('skips exact strict route and does not render it and any of its child routes', () => {
      const routes = [
        {
          component: Comp,
          path: '/path/',
          exact: true,
          strict: true,
          routes: [{component: Comp}, {component: Comp}],
        },
      ];

      renderAtLocation('/path/child', routes);
      renderAtLocation('/', routes);
      renderAtLocation('/path', routes);

      expect(renderedRoutes).toEqual([]);
    });

    it('renders the matched exact strict route but not its child routes if they do not match', () => {
      const shouldRender = {
        component: Comp,
        exact: true,
        strict: true,
        path: '/path/',
      };
      const routes = [
        {component: Comp, path: '/path', exact: true, strict: true},
        {
          component: Comp,
          path: '/path/',
          exact: true,
          strict: true,
          routes: [
            {component: Comp, exact: true, strict: true, path: '/path'},
            shouldRender,
          ],
        },
      ];

      renderAtLocation('/path/child/grandchild', routes);
      renderAtLocation('/path/', routes);

      expect(renderedRoutes).toEqual([routes[1], shouldRender]);
    });
  });

  it('allows rendering a component using a function with render property', () => {
    const routes: RouteConfig[] = [
      {path: '/path', render: (props) => <Comp {...props} />},
    ];

    renderAtLocation('/path', routes);

    expect(renderedRoutes).toEqual([routes[0]]);
  });
});

describe('renderRoutes and matchRoutes', () => {
  let renderedMatches: Match[];

  function Comp({match, route}: RouteConfigComponentProps) {
    renderedMatches.push(match);
    return renderRoutes(route!.routes);
  }

  function expectSameMatches(routes: RouteConfig[], pathname: string) {
    renderedMatches = [];
    renderAtLocation(pathname, routes);
    const branch = matchRoutes(routes, pathname);
    expect(renderedMatches).toEqual(branch.map(({match}) => match));
    return branch;
  }

  const nestedRoutes: RouteConfig[] = [
    {
      path: '/pepper',
      component: Comp,
      routes: [
        {
          path: '/pepper/:type',
          component: Comp,
          routes: [{path: '/pepper/:type/scoville', component: Comp}],
        },
      ],
    },
    {
      path: undefined,
      component: Comp,
      routes: [{path: '/ghost', component: Comp}],
    },
  ];

  it('generates the same matches', () => {
    expect(
      expectSameMatches(nestedRoutes, '/pepper/jalapeno/scoville'),
    ).toHaveLength(3);
    expect(expectSameMatches(nestedRoutes, '/pepper/jalapeno')).toHaveLength(0);
  });

  it('generates the same matches with pathless routes', () => {
    expect(expectSameMatches(nestedRoutes, '/ghost')).toHaveLength(2);
  });

  it('generates the same matches with routes using exact', () => {
    const routes = [
      {path: '/pepper/habanero', component: Comp, exact: true},
      {path: '/pepper', component: Comp, exact: true},
    ];
    expect(expectSameMatches(routes, '/pepper')).toHaveLength(1);
  });

  it('generates the same matches with routes using exact + strict', () => {
    const routes = [
      {
        path: '/pepper/',
        component: Comp,
        strict: true,
        exact: true,
        routes: [
          {path: '/pepper', component: Comp, strict: true, exact: true},
          {path: '/pepper/', component: Comp, strict: true, exact: true},
        ],
      },
    ];
    expect(expectSameMatches(routes, '/pepper')).toHaveLength(0);
    expect(expectSameMatches(routes, '/pepper/')).toHaveLength(2);
  });

  it('generates the same matches with parents sharing the same path', () => {
    const routes = [
      {
        path: '/',
        component: Comp,
        routes: [{path: '/page1', component: Comp, exact: true}],
      },
      {
        path: '/',
        component: Comp,
        routes: [{path: '/page2', component: Comp, exact: true}],
      },
      {path: '*', component: Comp},
    ];
    expect(expectSameMatches(routes, '/page1')).toHaveLength(2);
    expect(expectSameMatches(routes, '/page2')).toHaveLength(2);
    expect(expectSameMatches(routes, '/unknown')).toHaveLength(1);
  });
});
