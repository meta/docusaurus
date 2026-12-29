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

const ColumnSeparator = '   ';

// Wrapping a narrower last column would be less readable than not wrapping it
const LastColumnMinWidth = 20;

export function formatTable({
  head,
  rows,
  maxWidth = Infinity,
}: {
  head: Row;
  rows: Row[];
  maxWidth?: number;
}): string {
  const headLines = splitMultilineRow(head.map((cell) => logger.bold(cell)));
  const rowLines = rows.flatMap(splitMultilineRow);
  const columnWidths = _.unzip([...headLines, ...rowLines]).map(getColumnWidth);
  const lastColumnMaxWidth = getLastColumnMaxWidth(columnWidths, maxWidth);
  return [...headLines, createHeadSeparator(head, columnWidths), ...rowLines]
    .flatMap((line) => wrapLastCell(line, lastColumnMaxWidth))
    .map((line) => formatLine(line, columnWidths))
    .join('\n');
}

// The last column is not padded: its rule only underlines the head cell
function createHeadSeparator(head: Row, columnWidths: number[]): Row {
  const ruleWidths = [
    ...columnWidths.slice(0, -1),
    getVisibleWidth(head.at(-1)!),
  ];
  return ruleWidths.map((width) => logger.subdue('─'.repeat(width)));
}

function splitMultilineRow(row: Row): Row[] {
  const cellsLines = row.map((cell) => cell.split('\n'));
  return _.zip(...cellsLines).map((line) => line.map((cell) => cell ?? ''));
}

function getLastColumnMaxWidth(
  columnWidths: number[],
  maxWidth: number,
): number {
  const otherColumnWidths = columnWidths.slice(0, -1);
  const lastColumnStart =
    _.sum(otherColumnWidths) +
    otherColumnWidths.length * ColumnSeparator.length;
  const lastColumnMaxWidth = maxWidth - lastColumnStart;
  return lastColumnMaxWidth < LastColumnMinWidth
    ? Infinity
    : lastColumnMaxWidth;
}

// The wrapped text continues on extra lines, below the last column
function wrapLastCell(line: Row, maxWidth: number): Row[] {
  const otherCells = line.slice(0, -1);
  const emptyOtherCells = otherCells.map(() => '');
  const [firstTextLine, ...otherTextLines] = wrapText(line.at(-1)!, maxWidth);
  return [
    [...otherCells, firstTextLine!],
    ...otherTextLines.map((textLine) => [...emptyOtherCells, textLine]),
  ];
}

function wrapText(text: string, maxWidth: number): string[] {
  if (getVisibleWidth(text) <= maxWidth) {
    return [text];
  }

  const unindentedText = text.trimStart();
  const indentation = text.slice(0, text.length - unindentedText.length);
  const [firstWord = '', ...otherWords] = unindentedText.split(' ');

  const textLines: string[] = [];
  let currentLine = indentation + firstWord;
  otherWords.forEach((word) => {
    const extendedLine = `${currentLine} ${word}`;
    if (getVisibleWidth(extendedLine) > maxWidth) {
      textLines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = extendedLine;
    }
  });
  return [...textLines, currentLine];
}

function getColumnWidth(columnCells: string[]): number {
  return Math.max(...columnCells.map(getVisibleWidth));
}

function formatLine(line: Row, columnWidths: number[]): string {
  return line
    .map((cell, column) => padCell(cell, columnWidths[column]!))
    .join(ColumnSeparator)
    .trimEnd();
}

function padCell(cell: string, width: number): string {
  return cell + ' '.repeat(width - getVisibleWidth(cell));
}

// Colored cells contain ANSI escape codes, that take no space in the terminal
function getVisibleWidth(cell: string): number {
  return stripVTControlCharacters(cell).length;
}
