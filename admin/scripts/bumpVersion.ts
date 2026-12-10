/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Sets the version of all the monorepo packages, which are released together.
// Usage: pnpm bumpVersion <version>

import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

type DependencyType = 'dependencies' | 'devDependencies';
type Manifest = {[type in DependencyType]?: {[name: string]: string}};
type WorkspacePackage = {name: string; path: string};

const RootDir = path.resolve(import.meta.dirname, '../..');
const TemplatesDir = path.join(RootDir, 'packages/create-docusaurus/templates');
const DependencyTypes: DependencyType[] = ['dependencies', 'devDependencies'];

await main();

async function main() {
  const version = getVersionArgument();

  setWorkspacePackagesVersion(version);
  await setTemplatesWorkspaceDependenciesVersion(version);
  updateLockfile();
}

function getVersionArgument(): string {
  const version = process.argv[2];
  if (!version) {
    throw new Error('Usage: pnpm bumpVersion <version>');
  }
  return version;
}

function setWorkspacePackagesVersion(version: string) {
  pnpm([
    'version',
    version,
    '--recursive',
    '--filter',
    '!root',
    // Recursive mode doesn't commit
    '--no-git-checks',
  ]);
}

// Init templates can't use the workspace: protocol, which pnpm replaces on
// publish: they are copied to user sites as is
async function setTemplatesWorkspaceDependenciesVersion(version: string) {
  const workspacePackages = listWorkspacePackages();
  const workspacePackageNames = workspacePackages.map((pkg) => pkg.name);
  const templates = workspacePackages.filter(
    (pkg) => path.dirname(pkg.path) === TemplatesDir,
  );

  for (const template of templates) {
    const manifestPath = path.join(template.path, 'package.json');
    const manifest = await readManifest(manifestPath);
    const bumpedManifest = setDependenciesVersion({
      manifest,
      dependencyNames: workspacePackageNames,
      version,
    });
    await writeManifest(manifestPath, bumpedManifest);
  }
}

// The lockfile stores the dependency versions of the init templates
function updateLockfile() {
  pnpm(['install', '--lockfile-only']);
}

function setDependenciesVersion({
  manifest,
  dependencyNames,
  version,
}: {
  manifest: Manifest;
  dependencyNames: string[];
  version: string;
}): Manifest {
  const bumpedManifest = {...manifest};
  for (const type of DependencyTypes) {
    const dependencies = manifest[type];
    if (dependencies) {
      bumpedManifest[type] = Object.fromEntries(
        Object.entries(dependencies).map(([name, currentVersion]) => [
          name,
          dependencyNames.includes(name) ? version : currentVersion,
        ]),
      );
    }
  }
  return bumpedManifest;
}

function listWorkspacePackages(): WorkspacePackage[] {
  const stdout = execFileSync(
    'pnpm',
    ['list', '--recursive', '--depth', '-1', '--json'],
    {cwd: RootDir, encoding: 'utf8'},
  );
  return JSON.parse(stdout);
}

function pnpm(args: string[]) {
  execFileSync('pnpm', args, {cwd: RootDir, stdio: 'inherit'});
}

async function readManifest(manifestPath: string): Promise<Manifest> {
  return JSON.parse(await fs.readFile(manifestPath, 'utf8'));
}

async function writeManifest(manifestPath: string, manifest: Manifest) {
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}
