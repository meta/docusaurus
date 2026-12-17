/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from 'node:path';
import {logger} from '@docusaurus/logger';
import {fs} from '@docusaurus/fs';
import {type PackageManager} from './constants.js';

/**
 * We use a simple kebab-case-like conversion
 * It's not perfect, but good enough
 * We don't want to depend on lodash in this package
 * See https://github.com/meta/docusaurus/pull/11653
 * @param siteName
 */
export function siteNameToPackageName(siteName: string): string {
  const match = siteName.match(
    /[A-Z]{2,}(?=[A-Z][a-z]+\d*|\b|_)|[A-Z]?[a-z]+\d*|[A-Z]|\d+/g,
  );
  if (match) {
    return match.map((x) => x.toLowerCase()).join('-');
  }
  return siteName;
}

type PackageJson = {[key: string]: unknown};
type Dependencies = {[name: string]: string};

export async function updatePkg(
  pkgPath: string,
  update: (pkg: PackageJson) => PackageJson,
): Promise<void> {
  const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8')) as PackageJson;
  const newPkg = update(pkg);

  await fs.mkdir(path.dirname(pkgPath), {recursive: true});
  await fs.writeFile(pkgPath, `${JSON.stringify(newPkg, null, 2)}\n`);
}

const DependencyFields = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

export function pinWorkspaceDependencies(
  pkg: PackageJson,
  version: string,
): PackageJson {
  const pinnedFields = DependencyFields.filter((field) => field in pkg).map(
    (field) => [
      field,
      pinWorkspaceSpecifiers(pkg[field] as Dependencies, version),
    ],
  );
  return {...pkg, ...Object.fromEntries(pinnedFields)};
}

function pinWorkspaceSpecifiers(
  dependencies: Dependencies,
  version: string,
): Dependencies {
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, specifier]) => [
      name,
      specifier === 'workspace:*' ? version : specifier,
    ]),
  );
}

export function printPackageManagerHelp({
  pkgManager,
  cdpath,
}: {
  pkgManager: PackageManager;
  cdpath: string;
}) {
  const useNpm = pkgManager === 'npm';
  const useBun = pkgManager === 'bun';
  const run = useNpm || useBun ? 'run ' : '';
  logger.success`Created name=${cdpath}.`;
  logger.info`Inside that directory, you can run several commands:

  code=${`${pkgManager} start`}
    Starts the development server.

  code=${`${pkgManager} ${run}build`}
    Bundles your website into static files for production.

  code=${`${pkgManager} ${run}serve`}
    Serves the built website locally.

  code=${`${pkgManager} ${run}deploy`}
    Publishes the website to GitHub pages.

We recommend that you begin by typing:

  code=${`cd ${cdpath}`}
  code=${`${pkgManager} start`}

Happy building awesome websites!
`;
}
