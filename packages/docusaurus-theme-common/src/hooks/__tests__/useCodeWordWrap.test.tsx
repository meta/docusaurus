/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
// @vitest-environment jsdom
import {describe, expect, it} from 'vitest';
import {render, waitFor} from '@testing-library/react';
import {useCodeWordWrap} from '../useCodeWordWrap';

describe('useCodeWordWrap', () => {
  function createCodeBlock() {
    const renders = {count: 0};
    function CodeBlock() {
      renders.count += 1;
      const wordWrap = useCodeWordWrap();
      return (
        <pre
          ref={wordWrap.codeBlockRef}
          data-scrollable={wordWrap.isCodeScrollable}>
          <code>code</code>
        </pre>
      );
    }
    return {CodeBlock, renders};
  }

  it('renders a code block only once on mount', () => {
    const {CodeBlock, renders} = createCodeBlock();

    render(<CodeBlock />);

    expect(renders.count).toBe(1);
  });

  it('updates a code block when its tab becomes visible', async () => {
    const {CodeBlock} = createCodeBlock();
    const {container} = render(
      <div role="tabpanel" hidden>
        <CodeBlock />
      </div>,
    );
    const codeBlock = container.querySelector('pre')!;
    expect(codeBlock.dataset.scrollable).toBe('false');

    // jsdom has no layout: fake a code block wider than its visible tab
    Object.defineProperty(codeBlock, 'scrollWidth', {value: 100});
    container.querySelector('[role=tabpanel]')!.removeAttribute('hidden');

    await waitFor(() => expect(codeBlock.dataset.scrollable).toBe('true'));
  });
});
