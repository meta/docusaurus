/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {afterEach, describe, expect, it, vi} from 'vitest';
import {render} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {HelmetProvider} from 'react-helmet-async';

import Head from '../Head';

describe('Head', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    HelmetProvider.canUseDOM = false;
  });

  it('does exactly what Helmet does', () => {
    const helmetContext = {};

    const {container} = render(
      <HelmetProvider context={helmetContext}>
        <Head>
          <meta property="og:type" content="article" />
          <meta property="og:description" content="some description" />
        </Head>
        <Head>
          <meta
            property="og:description"
            content="some description overridden"
          />
        </Head>
        <Head>
          <meta property="duplicated?" content="this property is duplicated" />
          <meta property="duplicated?" content="another one" />
        </Head>
        <div>Content</div>
      </HelmetProvider>,
    );

    expect(container.firstElementChild).toMatchInlineSnapshot(`
      <div>
        Content
      </div>
    `);
    expect(helmetContext).toMatchInlineSnapshot(`
      {
        "helmet": <html>
          <head>
            <meta
              content="article"
              data-rh={true}
              property="og:type"
            />
            <meta
              content="some description overridden"
              data-rh={true}
              property="og:description"
            />
            <meta
              content="this property is duplicated"
              data-rh={true}
              property="duplicated?"
            />
            <meta
              content="another one"
              data-rh={true}
              property="duplicated?"
            />
            <title
              data-rh={true}
            />
          </head>
          <body />
        </html>,
      }
    `);
  });

  // See https://github.com/meta/docusaurus/pull/13421
  it('does not update the title during hydration', () => {
    // The Helmet snapshot serializer sets it to false for all tests
    HelmetProvider.canUseDOM = true;
    // Helmet updates the title in an animation frame: run it immediately
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });

    let titleDuringHydration;
    function Page() {
      titleDuringHydration = document.title;
      return (
        <Head>
          <title>Page title</title>
        </Head>
      );
    }

    document.title = 'Static title';
    render(
      <HelmetProvider>
        <Head>
          <title>Site title</title>
        </Head>
        <Page />
      </HelmetProvider>,
      {hydrate: true},
    );

    expect(titleDuringHydration).toBe('Static title');
    expect(document.title).toBe('Page title');
  });
});
