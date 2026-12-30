/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import {render} from '@testing-library/react';
import {useCodeWordWrap, type WordWrap} from '../useCodeWordWrap';

describe('useCodeWordWrap', () => {
  it('returns the same object across re-renders', () => {
    const results: WordWrap[] = [];
    function CodeBlock() {
      const wordWrap = useCodeWordWrap();
      results.push(wordWrap);
      return (
        <pre ref={wordWrap.codeBlockRef}>
          <code>code</code>
        </pre>
      );
    }

    const {rerender} = render(<CodeBlock />);
    rerender(<CodeBlock />);

    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results.at(-1)).toBe(results.at(-2));
  });
});
