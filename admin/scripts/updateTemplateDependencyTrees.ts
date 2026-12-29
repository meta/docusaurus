/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Prints the dependency trees of a newly initialized site to committed files:
// a PR diff shows the dependencies it adds, removes or updates.
// Init templates are workspace packages: pnpm reads their dependencies from
// the lockfile, no need to install a site.
// See https://github.com/meta/docusaurus/pull/13202

import fs from 'node:fs/promises';
import path from 'node:path';
import {x} from 'tinyexec';

const RootDir = path.resolve(import.meta.dirname, '../..');
const TreesDir = path.join(RootDir, 'admin/template-dependency-trees');

// The TypeScript template has more devDependencies than the JavaScript one
const TemplatePath = 'packages/create-docusaurus/templates/classic-typescript';
const TemplateDir = path.join(RootDir, TemplatePath);

// Without a type, pnpm also lists the devDependencies of our workspace
// packages, which sites don't install
await writeDependencyTree('prod', 'dependencies.txt');
await writeDependencyTree('dev', 'devDependencies.txt');

async function writeDependencyTree(type: 'prod' | 'dev', fileName: string) {
  const {stdout: tree} = await x(
    'pnpm',
    ['list', `--${type}`, '--lockfile-only', '--depth', 'Infinity'],
    {
      nodeOptions: {cwd: TemplateDir, stdio: ['pipe', 'pipe', 'inherit']},
      throwOnError: true,
    },
  );
  // pnpm prints the absolute path of the template, different on each machine
  const portableTree = tree.replaceAll(TemplateDir, TemplatePath);
  await fs.writeFile(path.join(TreesDir, fileName), portableTree);
}
