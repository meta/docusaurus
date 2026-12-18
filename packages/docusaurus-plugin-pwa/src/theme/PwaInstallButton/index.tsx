/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {type ReactNode, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Translate from '@docusaurus/Translate';
import type {Props} from '@theme/PwaInstallButton';

// See https://developer.mozilla.org/en-US/docs/Web/API/Navigator/install
type NavigatorWithInstall = Navigator & {install: () => Promise<unknown>};

export default function PwaInstallButton({
  className = 'button button--secondary',
}: Props): ReactNode {
  const isBrowser = useIsBrowser();
  const [isInstalled, setIsInstalled] = useState(false);

  if (!isBrowser || isInstalled || !canInstall()) {
    return null;
  }

  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        if (await install()) {
          setIsInstalled(true);
        }
      }}>
      <Translate
        id="theme.PwaInstallButton.label"
        description="The label of the button to install the site as an app">
        Install app
      </Translate>
    </button>
  );
}

function canInstall(): boolean {
  const isSupported = 'install' in navigator;
  const isTopLevel = window.self === window.top;
  const isInBrowserTab = window.matchMedia('(display-mode: browser)').matches;
  return isSupported && isTopLevel && isInBrowserTab;
}

async function install(): Promise<boolean> {
  try {
    await (navigator as NavigatorWithInstall).install();
    return true;
  } catch (error) {
    const isCancelled =
      error instanceof DOMException && error.name === 'AbortError';
    if (!isCancelled) {
      console.error('[Docusaurus-PWA] App installation failed', error);
    }
    return false;
  }
}
