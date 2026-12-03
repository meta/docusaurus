/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Snapshots the dependencies a newly initialized site installs, to review on
// Argos the dependencies a PR adds, removes or updates.
// Init templates are workspace packages: the monorepo lockfile already
// resolves their dependencies, no need to install a site.

import fs from 'node:fs/promises';
import path from 'node:path';
import {loadAll as loadAllYaml} from 'js-yaml';

const RootDir = path.resolve(import.meta.dirname, '..');
const SnapshotsDir = path.join(import.meta.dirname, 'dependency-snapshots');

// The TypeScript template installs a superset of the JavaScript one
const SiteImporterId =
  'packages/create-docusaurus/templates/classic-typescript';

// Starts with "(" to sort before all package names
const SiteName = '(site)';

type ResolvedVersions = {[dependencyName: string]: string};

type ImporterDependencies = {[dependencyName: string]: {version: string}};

// A workspace package
type Importer = {
  dependencies?: ImporterDependencies;
  devDependencies?: ImporterDependencies;
  optionalDependencies?: ImporterDependencies;
};

// A registry package
type Snapshot = {
  dependencies?: ResolvedVersions;
  optionalDependencies?: ResolvedVersions;
};

// See https://github.com/pnpm/spec/blob/master/lockfile/9.0.md
type Lockfile = {
  importers: {[importerId: string]: Importer};
  snapshots: {[snapshotId: string]: Snapshot};
};

type PackageRef =
  | {type: 'importer'; id: string; name: string}
  | {type: 'snapshot'; id: string; name: string; version: string};

type Package = {
  name: string;
  // Workspace packages have no version in the lockfile
  version: string | undefined;
  dependencyNames: string[];
};

async function main() {
  const lockfile = await loadLockfile();
  const packages = collectSitePackages(lockfile);

  await fs.mkdir(SnapshotsDir, {recursive: true});
  await writeSnapshot('dependency-tree.txt', formatDependencyTree(packages));
  await writeSnapshot(
    'dependency-versions.txt',
    formatDependencyVersions(packages),
  );

  console.log(`Snapshotted ${packages.length} packages to ${SnapshotsDir}`);
}

async function loadLockfile(): Promise<Lockfile> {
  const content = await fs.readFile(
    path.join(RootDir, 'pnpm-lock.yaml'),
    'utf8',
  );
  // The first YAML document locks pnpm itself, the last one the workspace
  const documents = loadAllYaml(content) as Lockfile[];
  return documents.at(-1)!;
}

async function writeSnapshot(fileName: string, content: string) {
  await fs.writeFile(path.join(SnapshotsDir, fileName), content);
}

function collectSitePackages(lockfile: Lockfile): Package[] {
  const packages = new Map<string, Package>();
  const pendingRefs: PackageRef[] = [
    {type: 'importer', id: SiteImporterId, name: SiteName},
  ];

  while (pendingRefs.length > 0) {
    const ref = pendingRefs.pop()!;
    if (!packages.has(ref.id)) {
      const dependencyRefs = getDependencyRefs(lockfile, ref);
      packages.set(ref.id, {
        name: ref.name,
        version: ref.type === 'snapshot' ? ref.version : undefined,
        dependencyNames: dependencyRefs.map((dependency) => dependency.name),
      });
      pendingRefs.push(...dependencyRefs);
    }
  }

  return Array.from(packages.values());
}

// One block per package, listing its direct dependencies: it reads like a
// tree, but a package used many times has a single block to diff
function formatDependencyTree(packages: Package[]): string {
  const dependencyNamesByPackageName = new Map<string, Set<string>>();
  // A package installed in multiple versions gets a single block
  packages.forEach(({name, dependencyNames}) => {
    const mergedNames = dependencyNamesByPackageName.get(name) ?? new Set();
    dependencyNames.forEach((dependencyName) =>
      mergedNames.add(dependencyName),
    );
    dependencyNamesByPackageName.set(name, mergedNames);
  });

  const blocks = Array.from(dependencyNamesByPackageName.keys())
    .sort()
    .map((name) => {
      const dependencyNames = Array.from(
        dependencyNamesByPackageName.get(name)!,
      ).sort();
      return [name, ...dependencyNames.map((n) => `  ${n}`)].join('\n');
    });

  return `${blocks.join('\n\n')}\n`;
}

function formatDependencyVersions(packages: Package[]): string {
  const lines = packages
    .filter((pkg) => pkg.version !== undefined)
    .map((pkg) => `${pkg.name}@${pkg.version}`);
  const uniqueLines = Array.from(new Set(lines)).sort();
  return `${uniqueLines.join('\n')}\n`;
}

function getDependencyRefs(lockfile: Lockfile, ref: PackageRef): PackageRef[] {
  return ref.type === 'importer'
    ? getImporterDependencyRefs(lockfile, ref.id)
    : getSnapshotDependencyRefs(lockfile, ref.id);
}

function getImporterDependencyRefs(
  lockfile: Lockfile,
  importerId: string,
): PackageRef[] {
  const importer = lockfile.importers[importerId];
  if (!importer) {
    throw new Error(`Can't find lockfile importer ${importerId}`);
  }

  const installedDependencies = {
    ...importer.dependencies,
    ...importer.optionalDependencies,
    // Only the site installs its devDependencies, not the packages it uses
    ...(importerId === SiteImporterId ? importer.devDependencies : {}),
  };

  return Object.entries(installedDependencies).map(([name, {version}]) =>
    version.startsWith('link:')
      ? {
          type: 'importer',
          id: path.posix.join(importerId, version.slice('link:'.length)),
          name,
        }
      : createSnapshotRef(lockfile, name, version),
  );
}

function getSnapshotDependencyRefs(
  lockfile: Lockfile,
  snapshotId: string,
): PackageRef[] {
  const snapshot = lockfile.snapshots[snapshotId]!;
  const installedDependencies = {
    ...snapshot.dependencies,
    ...snapshot.optionalDependencies,
  };
  return Object.entries(installedDependencies).map(([name, version]) =>
    createSnapshotRef(lockfile, name, version),
  );
}

function createSnapshotRef(
  lockfile: Lockfile,
  dependencyName: string,
  version: string,
): PackageRef {
  // An aliased dependency has the snapshot id of its target as version
  // Like "typescript: '@typescript/typescript6@6.0.2'"
  const snapshotId = [`${dependencyName}@${version}`, version].find(
    (id) => id in lockfile.snapshots,
  );
  if (!snapshotId) {
    throw new Error(
      `Can't find lockfile snapshot of ${dependencyName}@${version}`,
    );
  }
  return {type: 'snapshot', id: snapshotId, ...parseSnapshotId(snapshotId)};
}

// Like "@mdx-js/react@3.1.1(@types/react@19.3.0)(react@19.3.0)"
function parseSnapshotId(snapshotId: string): {name: string; version: string} {
  const match = /^(?<name>@?[^@]+)@(?<version>[^(]+)/.exec(snapshotId);
  if (!match) {
    throw new Error(`Can't parse lockfile snapshot id ${snapshotId}`);
  }
  return {name: match.groups!.name!, version: match.groups!.version!};
}

await main();
