/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {siteNameToPackageName, pinWorkspaceDependencies} from '../utils';

describe('siteNameToPackageName', () => {
  it('converts simple cases', () => {
    const testCases: [string, string][] = [
      ['Foo Bar', 'foo-bar'],
      ['fooBar', 'foo-bar'],
      ['__FOO_BAR__', 'foo-bar'],
      ['XMLHttpRequest', 'xml-http-request'],
      ['sitemapXML', 'sitemap-xml'],
      ['XMLHttp', 'xml-http'],
      ['xml-http', 'xml-http'],
    ];

    testCases.forEach(([input, expected]) => {
      expect(siteNameToPackageName(input)).toEqual(expected);
    });
  });

  it('converts ñ', () => {
    expect(siteNameToPackageName('mañanaFoo')).toEqual('ma-ana-foo');
  });

  it('converts __', () => {
    expect(siteNameToPackageName('foo__bar')).toEqual('foo-bar');
  });

  it('skips 🔥', () => {
    expect(siteNameToPackageName('🔥')).toEqual('🔥');
  });

  it('skips !!!', () => {
    expect(siteNameToPackageName('!!!')).toEqual('!!!');
  });
});

describe('pinWorkspaceDependencies', () => {
  it('replaces workspace:* specifiers with the version', () => {
    const pkg = {
      name: 'docusaurus-2-classic-template',
      version: '4.0.0',
      dependencies: {
        '@docusaurus/core': 'workspace:*',
        react: '^19.3.1',
      },
      devDependencies: {
        '@docusaurus/types': 'workspace:*',
        typescript: '~7.0.2',
      },
      peerDependencies: {
        '@docusaurus/plugin-content-docs': 'workspace:*',
      },
      optionalDependencies: {
        '@docusaurus/faster': 'workspace:*',
      },
    };

    expect(pinWorkspaceDependencies(pkg, '4.1.0-canary-123')).toEqual({
      name: 'docusaurus-2-classic-template',
      version: '4.0.0',
      dependencies: {
        '@docusaurus/core': '4.1.0-canary-123',
        react: '^19.3.1',
      },
      devDependencies: {
        '@docusaurus/types': '4.1.0-canary-123',
        typescript: '~7.0.2',
      },
      peerDependencies: {
        '@docusaurus/plugin-content-docs': '4.1.0-canary-123',
      },
      optionalDependencies: {
        '@docusaurus/faster': '4.1.0-canary-123',
      },
    });
  });

  it('keeps a package without dependencies as is', () => {
    const pkg = {name: 'site', scripts: {start: 'docusaurus start'}};

    expect(pinWorkspaceDependencies(pkg, '4.0.0')).toEqual(pkg);
  });

  it('keeps the order of fields and dependencies', () => {
    const pkg = {
      devDependencies: {b: 'workspace:*', a: '1.0.0'},
      name: 'site',
      dependencies: {d: '2.0.0', c: 'workspace:*'},
    };

    expect(JSON.stringify(pinWorkspaceDependencies(pkg, '4.0.0'))).toBe(
      JSON.stringify({
        devDependencies: {b: '4.0.0', a: '1.0.0'},
        name: 'site',
        dependencies: {d: '2.0.0', c: '4.0.0'},
      }),
    );
  });
});
