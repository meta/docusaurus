/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {useState} from 'react';
import {useHistory} from '@docusaurus/router';
import {isRegexpStringMatch} from '@docusaurus/theme-common';
import type {ThemeConfigAlgolia} from '@docusaurus/theme-search-algolia';
import type {DocSearchModalProps} from '@docsearch/react';

type Navigator = Required<
  Pick<NonNullable<DocSearchModalProps['navigator']>, 'navigate'>
>;

export function useDocSearchNavigator({
  externalUrlRegex,
}: Pick<ThemeConfigAlgolia, 'externalUrlRegex'>): Navigator {
  const history = useHistory();
  const [navigator] = useState<Navigator>(() => {
    return {
      navigate(params) {
        // Algolia results could contain URL's from other domains which cannot
        // be served through history and should navigate with window.location
        if (isRegexpStringMatch(externalUrlRegex, params.itemUrl)) {
          window.location.href = params.itemUrl;
        } else {
          history.push(params.itemUrl);
        }
      },
    };
  });
  return navigator;
}
