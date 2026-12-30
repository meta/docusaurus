/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import {useDocSearchNavigator} from '../client/useDocSearchNavigator';

const history = vi.hoisted(() => ({push: vi.fn()}));

vi.mock('@docusaurus/router', () => ({useHistory: () => history}));

type NavigateParams = Parameters<
  ReturnType<typeof useDocSearchNavigator>['navigate']
>[0];

function navigate(itemUrl: string) {
  const {result} = renderHook(() =>
    useDocSearchNavigator({externalUrlRegex: 'external'}),
  );
  result.current.navigate({itemUrl} as NavigateParams);
}

describe('useDocSearchNavigator', () => {
  it('navigates to internal urls with the router', () => {
    navigate('/docs/intro');
    expect(history.push).toHaveBeenCalledWith('/docs/intro');
  });

  it('navigates to external urls with the browser', () => {
    // jsdom only implements hash navigations
    navigate('#external');
    expect(window.location.hash).toBe('#external');
    expect(history.push).not.toHaveBeenCalled();
  });

  it('uses the latest externalUrlRegex', () => {
    const {result, rerender} = renderHook(useDocSearchNavigator, {
      initialProps: {externalUrlRegex: 'external'},
    });
    rerender({externalUrlRegex: 'other'});
    result.current.navigate({itemUrl: '/external'} as NavigateParams);
    expect(history.push).toHaveBeenCalledWith('/external');
  });
});
