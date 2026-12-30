/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {ReactNode} from 'react';
import registry from '@generated/registry';
import DebugLayout from '@theme/DebugLayout';
import styles from './styles.module.css';

// In production, they are module ids: the server and client ones can differ
// See https://github.com/meta/docusaurus/pull/PRNUM
const showResolvedPaths = process.env.NODE_ENV === 'development';

export default function DebugRegistry(): ReactNode {
  return (
    <DebugLayout>
      <h2>Registry</h2>
      <ul className="clean-list">
        {Object.entries(registry).map(([chunkName, [, resolved]]) => (
          <li key={chunkName} className={styles.listItem}>
            <div style={{marginBottom: '10px'}}>
              Chunk Name: <code>{chunkName}</code>
            </div>
            {showResolvedPaths && (
              <div>
                Resolved Path: <code>{resolved}</code>
              </div>
            )}
          </li>
        ))}
      </ul>
    </DebugLayout>
  );
}
