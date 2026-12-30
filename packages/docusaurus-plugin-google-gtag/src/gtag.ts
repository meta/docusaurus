/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ClientModule} from '@docusaurus/types';

const clientModule: ClientModule = {
  onRouteDidUpdate({location, previousLocation}) {
    if (
      previousLocation &&
      (location.pathname !== previousLocation.pathname ||
        location.search !== previousLocation.search ||
        location.hash !== previousLocation.hash)
    ) {
      onDocumentTitleUpdated(() => {
        // Always refer to the variable on window in case it gets overridden
        // elsewhere.
        window.gtag(
          'set',
          'page_path',
          location.pathname + location.search + location.hash,
        );
        window.gtag('event', 'page_view');
      });
    }
  },
};

// react-helmet-async updates the title in an animation frame, requested before
// this one. See https://github.com/meta/docusaurus/issues/7420
function onDocumentTitleUpdated(callback: () => void) {
  // Animation frames don't run in hidden tabs: the event could be lost
  if (document.hidden) {
    setTimeout(callback);
  } else {
    requestAnimationFrame(callback);
  }
}

export default clientModule;
