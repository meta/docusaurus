/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {stripVTControlCharacters} from 'node:util';
import {getThemeComponents} from '../components';
import {themeComponentsTable} from '../tables';
import {Components, ThemePath} from './testUtils';

describe('themeComponentsTable', () => {
  // Colored cells must not break the alignment of the columns
  beforeAll(() => {
    vi.stubEnv('FORCE_COLOR', '3');
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('aligns the columns of colored and multiline cells', async () => {
    const themeComponents = await getThemeComponents({
      themeName: 'myThemeName',
      themePath: ThemePath,
      swizzleConfig: {
        components: {
          [Components.ComponentInFolder]: {
            actions: {wrap: 'safe', eject: 'forbidden'},
            description: 'Description first line\nDescription second line',
          },
        },
      },
    });

    const table = themeComponentsTable(themeComponents);
    const tableWithoutColors = stripVTControlCharacters(table);

    expect(table).not.toBe(tableWithoutColors);
    expect(tableWithoutColors).toMatchInlineSnapshot(`
      "Components available for swizzle in myThemeName:
      Component name                          Wrap       Eject      Description
      ComponentInFolder                       Safe       Forbidden  Description first line
                                                                    Description second line
      ComponentInFolder/ComponentInSubFolder  Unsafe     Unsafe     N/A
      ComponentInFolder/Sibling               Unsafe     Unsafe     N/A
      FirstLevelComponent                     Unsafe     Unsafe     N/A
      JsComponent                             Unsafe     Unsafe     N/A
      NoIndex                                 Forbidden  Unsafe     N/A
      NoIndex/NoIndexComp1                    Unsafe     Unsafe     N/A
      NoIndex/NoIndexComp2                    Unsafe     Unsafe     N/A
      NoIndex/NoIndexSub                      Forbidden  Unsafe     N/A
      NoIndex/NoIndexSub/NoIndexSubComp       Unsafe     Unsafe     N/A
      "
    `);
  });
});
