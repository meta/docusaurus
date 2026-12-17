/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import type {ReactNode} from 'react';
import {act, renderHook} from '@testing-library/react';
import {MemoryRouter, useHistory} from 'react-router-dom';
import {fromPartial} from '@total-typescript/shoehorn';
import {Context} from '@docusaurus/core/src/client/docusaurusContext';
import {useActivePlugin, useActivePluginAndVersion} from '../index';
import type {GlobalPluginData} from '../index';
import type {DocusaurusContext} from '@docusaurus/types';

const docsData: GlobalPluginData = fromPartial({
  path: '/docs',
  versions: [
    {name: 'current', path: '/docs/next'},
    {name: '1.0.0', path: '/docs'},
  ],
});

const communityData: GlobalPluginData = fromPartial({
  path: '/community',
  versions: [{name: 'current', path: '/community'}],
});

// Must be stable, like in a real site, or the hooks can't return stable values
const docusaurusContext: DocusaurusContext = fromPartial({
  globalData: {
    'docusaurus-plugin-content-docs': {
      default: docsData,
      community: communityData,
    },
  },
});

function TestProviders({children}: {children: ReactNode}) {
  return (
    <MemoryRouter initialEntries={['/docs/next/intro']}>
      <Context value={docusaurusContext}>{children}</Context>
    </MemoryRouter>
  );
}

function renderHookWithHistory<T>(useHook: () => T) {
  const {result, rerender} = renderHook(
    () => ({value: useHook(), history: useHistory()}),
    {wrapper: TestProviders},
  );
  return {
    result,
    rerender,
    navigate: (pathname: string) =>
      act(() => result.current.history.push(pathname)),
  };
}

describe('useActivePlugin', () => {
  it('returns the same object across re-renders', () => {
    const {result, rerender} = renderHookWithHistory(() =>
      useActivePlugin({failfast: true}),
    );
    const firstValue = result.current.value;
    expect(firstValue).toEqual({pluginId: 'default', pluginData: docsData});

    rerender();

    expect(result.current.value).toBe(firstValue);
  });

  it('returns the same object after navigating within the same plugin', () => {
    const {result, navigate} = renderHookWithHistory(() => useActivePlugin());
    const firstValue = result.current.value;

    navigate('/docs/intro');

    expect(result.current.value).toBe(firstValue);
  });

  it('returns a new object after navigating to another plugin', () => {
    const {result, navigate} = renderHookWithHistory(() => useActivePlugin());
    const firstValue = result.current.value;

    navigate('/community/intro');

    expect(result.current.value).not.toBe(firstValue);
    expect(result.current.value).toEqual({
      pluginId: 'community',
      pluginData: communityData,
    });
  });
});

describe('useActivePluginAndVersion', () => {
  it('returns the same object across re-renders', () => {
    const {result, rerender} = renderHookWithHistory(() =>
      useActivePluginAndVersion(),
    );
    const firstValue = result.current.value;
    expect(firstValue).toEqual({
      activePlugin: {pluginId: 'default', pluginData: docsData},
      activeVersion: docsData.versions[0],
    });

    rerender();

    expect(result.current.value).toBe(firstValue);
  });

  it('returns the same object after navigating within the same version', () => {
    const {result, navigate} = renderHookWithHistory(() =>
      useActivePluginAndVersion(),
    );
    const firstValue = result.current.value;

    navigate('/docs/next/other-doc');

    expect(result.current.value).toBe(firstValue);
  });

  it('returns a new object after navigating to another version', () => {
    const {result, navigate} = renderHookWithHistory(() =>
      useActivePluginAndVersion(),
    );
    const firstValue = result.current.value;

    navigate('/docs/intro');

    expect(result.current.value).not.toBe(firstValue);
    expect(result.current.value).toEqual({
      activePlugin: {pluginId: 'default', pluginData: docsData},
      activeVersion: docsData.versions[1],
    });
  });
});
