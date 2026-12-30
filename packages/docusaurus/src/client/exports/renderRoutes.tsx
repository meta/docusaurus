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

import type {ReactNode} from 'react';
import {Route, Switch} from 'react-router-dom';
import type {SwitchProps} from 'react-router-dom';
import type {RouteConfig, RouteConfigComponentProps} from 'react-router-config';

type ExtraProps = {[propName: string]: unknown};

export default function renderRoutes(
  routes: RouteConfig[] | undefined,
  extraProps: ExtraProps = {},
  switchProps: SwitchProps = {},
): ReactNode {
  if (!routes) {
    return null;
  }
  return (
    <Switch {...switchProps}>
      {routes.map((route, i) => (
        <Route
          key={route.key || i}
          path={route.path}
          exact={route.exact}
          strict={route.strict}
          render={(props) =>
            renderRouteElement(route, {...props, ...extraProps, route})
          }
        />
      ))}
    </Switch>
  );
}

function renderRouteElement(
  route: RouteConfig,
  props: RouteConfigComponentProps,
): ReactNode {
  if (route.render) {
    return route.render(props);
  }
  const RouteComponent = route.component!;
  return <RouteComponent {...props} />;
}
