/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import createRedirectPageContent from '../createRedirectPageContent';

describe('createRedirectPageContent', () => {
  it('works', () => {
    expect(
      createRedirectPageContent({toUrl: 'https://docusaurus.io/'}),
    ).toMatchSnapshot();
  });

  it('encodes uri special chars', () => {
    const result = createRedirectPageContent({
      toUrl: 'https://docusaurus.io/gr/σελιδας/',
    });
    expect(result).toContain(
      'https://docusaurus.io/gr/%CF%83%CE%B5%CE%BB%CE%B9%CE%B4%CE%B1%CF%82/',
    );
    expect(result).toMatchSnapshot();
  });

  it('does not encode twice urls that are already encoded', () => {
    const toUrl = 'https://example.com/a%20b/caf%C3%A9?q=x%26y#c%20d';
    expect(createRedirectPageContent({toUrl})).toContain(
      `window.location.href = "${toUrl}";`,
    );
  });

  it('encodes a literal % that is not part of an escape', () => {
    const result = createRedirectPageContent({
      toUrl: 'https://example.com/?q=100%&r=a%20b',
    });
    expect(result).toContain(
      `window.location.href = "https://example.com/?q=100%25&r=a%20b";`,
    );
  });

  it('does not escape HTML special chars in the script', () => {
    const result = createRedirectPageContent({
      toUrl: "/beginner's-guide?a=1&b=2",
    });
    expect(result).toContain(
      `window.location.href = "/beginner's-guide?a=1&b=2";`,
    );
  });
});
