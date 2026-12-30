/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import '../vendor-gtag'; // Global gtag types
import gtagClientModule from '../gtag';

function createLocation(pathname: string) {
  return {pathname, search: '', hash: '', state: undefined};
}

function navigateAndGetPageViewTitle(): Promise<string> {
  return new Promise((resolve) => {
    window.gtag = (...args: unknown[]) => {
      if (args[1] === 'page_view') {
        resolve(document.title);
      }
    };
    document.title = 'Old page';
    // Like react-helmet-async
    requestAnimationFrame(() => {
      document.title = 'New page';
    });
    gtagClientModule.onRouteDidUpdate!({
      previousLocation: createLocation('/old'),
      location: createLocation('/new'),
    });
  });
}

describe('gtag client module', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends the page view after the title update', async () => {
    await expect(navigateAndGetPageViewTitle()).resolves.toBe('New page');
  });

  it('sends the page view in a hidden tab, without animation frames', async () => {
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(0);

    await expect(navigateAndGetPageViewTitle()).resolves.toBe('Old page');
  });
});
