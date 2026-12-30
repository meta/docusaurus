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
    vi.useRealTimers();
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

  // See https://github.com/meta/docusaurus/pull/PRNUMBER
  it('does not update the document before the whole page is hydrated', () => {
    // The Helmet snapshot serializer sets it to false for all tests
    HelmetProvider.canUseDOM = true;
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
    });
    document.title = 'Page title';

    const titlesDuringHydration: string[] = [];
    function BrowserFrameDuringHydration() {
      vi.advanceTimersToNextFrame();
      titlesDuringHydration.push(document.title);
      return null;
    }

    render(
      <HelmetProvider>
        <Head>
          <title>Site title</title>
        </Head>
        <BrowserFrameDuringHydration />
        <Head>
          <title>Page title</title>
          <meta name="description" content="Page description" />
        </Head>
      </HelmetProvider>,
      {hydrate: true},
    );
    vi.advanceTimersToNextFrame();

    expect(titlesDuringHydration).toEqual(['Page title']);
    expect(document.title).toBe('Page title');
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'Page description',
    );
  });
});
