/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Sets the version of all the monorepo packages, which are released together.
// Usage: pnpm bumpVersion <version>

import {execFile, spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';

type DependencyType = 'dependencies' | 'devDependencies';
type Manifest = {[type in DependencyType]?: {[name: string]: string}};
type WorkspacePackage = {name: string; path: string};

const RootDir = path.resolve(import.meta.dirname, '../..');
const TemplatesDir = path.join(RootDir, 'packages/create-docusaurus/templates');
const DependencyTypes: DependencyType[] = ['dependencies', 'devDependencies'];

await main();

async function main() {
  const version = getVersionArgument();

  await setWorkspacePackagesVersion(version);
  await setTemplatesWorkspaceDependenciesVersion(version);
  await updateLockfile();
}

function getVersionArgument(): string {
  const version = process.argv[2];
  if (!version) {
    throw new Error('Usage: pnpm bumpVersion <version>');
  }
  return version;
}

async function setWorkspacePackagesVersion(version: string) {
  await pnpm([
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
  const workspacePackages = await listWorkspacePackages();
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
async function updateLockfile() {
  await pnpm(['install', '--lockfile-only']);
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

async function listWorkspacePackages(): Promise<WorkspacePackage[]> {
  const {stdout} = await promisify(execFile)(
    'pnpm',
    ['list', '--recursive', '--depth', '-1', '--json'],
    {cwd: RootDir},
  );
  return JSON.parse(stdout);
}

async function pnpm(args: string[]) {
  const child = spawn('pnpm', args, {cwd: RootDir, stdio: 'inherit'});
  const [exitCode] = await once(child, 'exit');
  if (exitCode !== 0) {
    throw new Error(`pnpm ${args.join(' ')} failed with exit code ${exitCode}`);
  }
}

async function readManifest(manifestPath: string): Promise<Manifest> {
  return JSON.parse(await fs.readFile(manifestPath, 'utf8'));
}

async function writeManifest(manifestPath: string, manifest: Manifest) {
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}
