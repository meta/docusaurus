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

const push = vi.hoisted(() => vi.fn());

vi.mock('@docusaurus/router', () => ({useHistory: () => ({push})}));

describe('useDocSearchNavigator', () => {
  it('navigates to internal urls with the router', () => {
    const {result} = renderHook(() => useDocSearchNavigator({}));
    result.current.navigate({itemUrl: '/docs/intro'});
    expect(push).toHaveBeenCalledWith('/docs/intro');
  });

  it('navigates to external urls with the browser', () => {
    const {result} = renderHook(() =>
      useDocSearchNavigator({externalUrlRegex: 'external'}),
    );
    // jsdom only implements hash navigations
    result.current.navigate({itemUrl: '#external'});
    expect(window.location.hash).toBe('#external');
  });

  it('uses the latest externalUrlRegex', () => {
    const {result, rerender} = renderHook(useDocSearchNavigator, {
      initialProps: {externalUrlRegex: 'external'},
    });
    rerender({externalUrlRegex: 'other'});
    result.current.navigate({itemUrl: '/external'});
    expect(push).toHaveBeenCalledWith('/external');
  });
});
