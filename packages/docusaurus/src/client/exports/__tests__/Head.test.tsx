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
  it('does not update any metadata during hydration', () => {
    // The Helmet snapshot serializer sets it to false for all tests
    HelmetProvider.canUseDOM = true;
    // Helmet updates the document in an animation frame: run it immediately
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });

    function getMetadata() {
      return {
        htmlClass: document.documentElement.className,
        title: document.title,
        description: document
          .querySelector('meta[name="description"]')
          ?.getAttribute('content'),
      };
    }

    let metadataDuringHydration;
    function Page() {
      metadataDuringHydration = getMetadata();
      return (
        <Head>
          <html className="page-class" />
          <title>Page title</title>
          <meta name="description" content="Page description" />
        </Head>
      );
    }

    document.documentElement.className = 'static-class';
    document.head.innerHTML = `
      <title>Static title</title>
      <meta name="description" content="Static description" data-rh="true">
    `;
    render(
      <HelmetProvider>
        <Head>
          <html className="site-class" />
          <title>Site title</title>
          <meta name="description" content="Site description" />
        </Head>
        <Page />
      </HelmetProvider>,
      {hydrate: true},
    );

    expect(metadataDuringHydration).toEqual({
      htmlClass: 'static-class',
      title: 'Static title',
      description: 'Static description',
    });
    expect(getMetadata()).toEqual({
      htmlClass: 'page-class',
      title: 'Page title',
      description: 'Page description',
    });
  });
});
