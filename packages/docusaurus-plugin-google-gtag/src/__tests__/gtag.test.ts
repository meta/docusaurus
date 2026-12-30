/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import '../vendor-gtag'; // Global gtag types
import gtagClientModule from '../gtag';

function navigate() {
  // Like react-helmet-async
  requestAnimationFrame(() => {
    document.title = 'New page';
  });
  gtagClientModule.onRouteDidUpdate!({
    previousLocation: {
      pathname: '/old',
      search: '',
      hash: '',
      state: undefined,
    },
    location: {
      pathname: '/new',
      search: '?a=b',
      hash: '#hash',
      state: undefined,
    },
  });
}

describe('gtag client module', () => {
  let pageViews: {title: string; path: unknown}[];

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'requestAnimationFrame'],
    });
    document.title = 'Old page';
    pageViews = [];
    let path: unknown;
    window.gtag = (...[command, name, value]: unknown[]) => {
      if (command === 'set' && name === 'page_path') {
        path = value;
      }
      if (command === 'event' && name === 'page_view') {
        pageViews.push({title: document.title, path});
      }
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('sends the page view with the title of the new page', () => {
    navigate();
    vi.runAllTimers();

    expect(pageViews).toEqual([{title: 'New page', path: '/new?a=b#hash'}]);
  });

  it('sends the page view in a hidden tab, without animation frames', () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);

    navigate();
    vi.runAllTimers();

    expect(pageViews).toHaveLength(1);
  });
});
