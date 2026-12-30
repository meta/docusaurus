/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import useDocusaurusContext from './useDocusaurusContext';
import type {StrictThemeConfig} from '@docusaurus/types';

export default function useThemeConfig(): StrictThemeConfig {
  return useDocusaurusContext().siteConfig.themeConfig as StrictThemeConfig;
}
