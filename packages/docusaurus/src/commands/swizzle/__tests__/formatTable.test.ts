/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {stripVTControlCharacters} from 'node:util';
import logger from '@docusaurus/logger';
import {formatTable} from '../formatTable';

describe('formatTable', () => {
  it('aligns columns on their widest cell', () => {
    const table = formatTable({
      head: ['Name', 'Status', 'Description'],
      rows: [
        ['A', 'Safe', 'First component'],
        ['LongerName', 'Forbidden', 'Second component'],
      ],
    });

    expect(table).toMatchInlineSnapshot(`
      "Name         Status      Description
      ──────────   ─────────   ───────────
      A            Safe        First component
      LongerName   Forbidden   Second component"
    `);
  });

  it('formats a table without rows', () => {
    const table = formatTable({head: ['Name', 'Status'], rows: []});

    expect(table).toMatchInlineSnapshot(`
      "Name   Status
      ────   ──────"
    `);
  });

  it('does not pad the last column', () => {
    const table = formatTable({
      head: ['Name', 'Description'],
      rows: [
        ['A', 'Short'],
        ['B', ''],
        ['C', 'Longer description'],
      ],
    });

    expect(table.split('\n')).toEqual([
      'Name   Description',
      '────   ───────────',
      'A      Short',
      'B',
      'C      Longer description',
    ]);
  });

  it('aligns the lines of multiline cells', () => {
    const table = formatTable({
      head: ['Name', 'Status', 'Description'],
      rows: [
        ['A', 'Safe', 'First line\nSecond line\nThird line'],
        ['B\nB2', 'Unsafe', 'Single line'],
      ],
    });

    expect(table).toMatchInlineSnapshot(`
      "Name   Status   Description
      ────   ──────   ───────────
      A      Safe     First line
                      Second line
                      Third line
      B      Unsafe   Single line
      B2"
    `);
  });

  it('keeps the indentation of multiline cells', () => {
    const table = formatTable({
      head: ['Name', 'Description'],
      rows: [['A', 'Parent\n  Child']],
    });

    expect(table.split('\n')).toEqual([
      'Name   Description',
      '────   ───────────',
      'A      Parent',
      '         Child',
    ]);
  });

  describe('with a max width', () => {
    const head = ['Name', 'Status', 'Description'];
    const rows = [
      ['A', 'Safe', 'A long description that does not fit the max width'],
      ['B', 'Unsafe', 'First line that is too long\nSecond line'],
      ['C', 'Unsafe', 'See https://example.com/a-long-url-that-can-not-wrap'],
    ];

    it('wraps the last column below itself', () => {
      const table = formatTable({head, rows, maxWidth: 40});

      expect(table).toMatchInlineSnapshot(`
        "Name   Status   Description
        ────   ──────   ───────────
        A      Safe     A long description that
                        does not fit the max
                        width
        B      Unsafe   First line that is too
                        long
                        Second line
        C      Unsafe   See
                        https://example.com/a-long-url-that-can-not-wrap"
      `);
    });

    it('keeps the indentation of wrapped lines', () => {
      const table = formatTable({
        head: ['Name', 'Description'],
        rows: [['A', 'Parent\n  - Child with a text that is too long']],
        maxWidth: 30,
      });

      expect(table.split('\n')).toEqual([
        'Name   Description',
        '────   ───────────',
        'A      Parent',
        '         - Child with a text',
        '       that is too long',
      ]);
    });

    it('does not wrap a last column that would be too narrow', () => {
      const table = formatTable({head, rows, maxWidth: 30});

      expect(table).toBe(formatTable({head, rows}));
    });
  });

  describe('with colors', () => {
    beforeAll(() => {
      vi.stubEnv('FORCE_COLOR', '3');
    });

    afterAll(() => {
      vi.unstubAllEnvs();
    });

    it('formats the head in bold and its separator in gray', () => {
      const table = formatTable({head: ['Name', 'Status'], rows: []});

      expect(table).toMatchInlineSnapshot(
        `
        "<bold>Name</intensity>   <bold>Status</intensity>
        <gray>────</color>   <gray>──────</color>"
      `,
      );
    });

    it('aligns columns with colored cells', () => {
      const table = formatTable({
        head: ['Name', 'Status', 'Description'],
        rows: [
          ['A', logger.green('Safe'), 'First component'],
          ['B', logger.red('Forbidden'), 'Second component'],
          ['C', 'Unsafe', 'Third component'],
        ],
      });

      expect(stripVTControlCharacters(table)).toMatchInlineSnapshot(`
        "Name   Status      Description
        ────   ─────────   ───────────
        A      Safe        First component
        B      Forbidden   Second component
        C      Unsafe      Third component"
      `);
    });
  });
});
