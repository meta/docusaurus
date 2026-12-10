/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {stripVTControlCharacters} from 'node:util';
import _ from 'lodash';
import logger from '@docusaurus/logger';

type Row = string[];

export function formatTable({head, rows}: {head: Row; rows: Row[]}): string {
  const allRows = [head.map((cell) => logger.bold(cell)), ...rows];
  const lines = allRows.flatMap(splitMultilineRow);
  const columnWidths = _.unzip(lines).map(getColumnWidth);
  return lines.map((line) => formatLine(line, columnWidths)).join('\n');
}

function splitMultilineRow(row: Row): Row[] {
  const cellsLines = row.map((cell) => cell.split('\n'));
  return _.zip(...cellsLines).map((line) => line.map((cell) => cell ?? ''));
}

function getColumnWidth(columnCells: string[]): number {
  return Math.max(...columnCells.map(getVisibleWidth));
}

function formatLine(line: Row, columnWidths: number[]): string {
  return line
    .map((cell, column) => padCell(cell, columnWidths[column]!))
    .join('  ')
    .trimEnd();
}

function padCell(cell: string, width: number): string {
  return cell + ' '.repeat(width - getVisibleWidth(cell));
}

// Colored cells contain ANSI escape codes, that take no space in the terminal
function getVisibleWidth(cell: string): number {
  return stripVTControlCharacters(cell).length;
}
