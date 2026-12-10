/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {stripVTControlCharacters} from 'node:util';
import _ from 'lodash';
import logger from '@docusaurus/logger';
import {SwizzleActions} from './actions';
import {actionStatusColor, actionStatusLabel} from './common';
import type {SwizzleActionStatus} from '@docusaurus/types';
import type {ThemeComponents} from './components';

function tableStatusLabel(status: SwizzleActionStatus): string {
  return actionStatusColor(status, actionStatusLabel(status));
}

function getStatusLabel(status: SwizzleActionStatus): string {
  return actionStatusColor(status, actionStatusLabel(status));
}

function statusList(): string {
  return `- ${tableStatusLabel('safe')}
  This component is safe to swizzle and was designed for this purpose.
  The swizzled component is retro-compatible with minor version upgrades.

- ${tableStatusLabel('unsafe')} (CLI option: ${logger.code('--danger')})
  This component is unsafe to swizzle, but you can still do it!
  Warning: we may release breaking changes within minor version upgrades.
  You will have to upgrade your component manually and maintain it over time.

  ${logger.green(
    'Tip',
  )}: your customization can't be done in a ${tableStatusLabel('safe')} way?
  Report it here: https://github.com/meta/docusaurus/discussions/5468

- ${tableStatusLabel('forbidden')}
  This component is not meant to be swizzled.`;
}

function actionsList(): string {
  return `- ${logger.bold('Wrap')} (CLI option: ${logger.code('--wrap')})
  Creates a wrapper around the original theme component.
  Allows rendering other components before/after the original theme component.

  ${logger.green('Tip')}: prefer ${logger.code(
    '--wrap',
  )} whenever possible to reduce the amount of code to maintain.

- ${logger.bold('Eject')} (CLI option: ${logger.code('--eject')})
  Ejects the full source code of the original theme component.
  Allows overriding of the original component entirely with your own UI and logic.

  ${logger.green('Tip')}: ${logger.code(
    '--eject',
  )} can be useful for completely redesigning a component.`;
}

export function swizzleHelp(): string {
  return `${logger.bold('Swizzle actions')}:
${actionsList()}

${logger.bold('Swizzle safety statuses')}:
${statusList()}

${logger.bold('Swizzle guide')}: https://docusaurus.io/docs/swizzling`;
}

export function themeComponentsTable(themeComponents: ThemeComponents): string {
  const head = [
    'Component name',
    ...SwizzleActions.map((action) => _.capitalize(action)),
    'Description',
  ];

  const rows = themeComponents.all.map((component) => [
    component,
    ...SwizzleActions.map((action) =>
      getStatusLabel(themeComponents.getActionStatus(component, action)),
    ),
    themeComponents.getDescription(component),
  ]);

  return `${logger.bold(
    `Components available for swizzle in ${logger.name(
      themeComponents.themeName,
    )}`,
  )}:
${formatTable({head, rows})}
`;
}

type Row = string[];

function formatTable({head, rows}: {head: Row; rows: Row[]}): string {
  const allRows = [head.map((cell) => logger.bold(cell)), ...rows];
  const lines = allRows.flatMap(splitMultilineRow);
  const columnWidths = _.unzip(lines).map(getColumnWidth);
  return lines.map((line) => formatLine(line, columnWidths)).join('\n');
}

// The description of a swizzle component can be multiline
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
