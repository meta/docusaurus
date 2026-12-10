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

// eslint-disable-next-line no-restricted-syntax -- TODO use the asynchronous API
import {execSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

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
  // eslint-disable-next-line no-restricted-syntax -- TODO use the asynchronous API
  const tree = execSync(
    `pnpm list --${type} --lockfile-only --depth Infinity`,
    {cwd: TemplateDir, encoding: 'utf8'},
  );
  // pnpm prints the absolute path of the template, different on each machine
  const portableTree = tree.replaceAll(TemplateDir, TemplatePath);
  await fs.writeFile(path.join(TreesDir, fileName), portableTree);
}
