/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {describe, expect, it} from 'vitest';
import {
  findElementById,
  parseHtml,
  serializeInnerHtml,
  updateAttribute,
  updateSrcsetUrls,
  visitElements,
  type HtmlElement,
} from '../htmlUtils';

function getElementById(html: string, id: string): HtmlElement {
  const element = findElementById(parseHtml(html), id);
  if (!element) {
    throw new Error(`No element with id "${id}"`);
  }
  return element;
}

function getVisitedTagNames(html: string): string[] {
  const tagNames: string[] = [];
  visitElements(getElementById(html, 'target'), (element) =>
    tagNames.push(element.tagName),
  );
  return tagNames;
}

describe('parseHtml + serializeInnerHtml', () => {
  it('serializes the content of the whole document', () => {
    expect(serializeInnerHtml(parseHtml('<p>Hello</p>'))).toBe(
      '<html><head></head><body><p>Hello</p></body></html>',
    );
  });

  it('serializes the content of an element, without the element', () => {
    const html = '<div id="target"><p>Hello <b>world</b></p></div>';
    expect(serializeInnerHtml(getElementById(html, 'target'))).toBe(
      '<p>Hello <b>world</b></p>',
    );
  });

  it('keeps entities, void elements and attributes as HTML', () => {
    const html = `<div id="target"><p title='a "quote"'>1 &lt; 2 &amp; &copy;</p><br/><img src="a.png" alt=""></div>`;
    expect(serializeInnerHtml(getElementById(html, 'target'))).toBe(
      '<p title="a &quot;quote&quot;">1 &lt; 2 &amp; ©</p><br><img src="a.png" alt="">',
    );
  });

  it('keeps the content of template, noscript and script elements', () => {
    const html =
      '<div id="target"><template><a href="/t">T</a></template><noscript><a href="/n">N</a></noscript><script>if (a < b) {}</script></div>';
    expect(serializeInnerHtml(getElementById(html, 'target'))).toBe(
      '<template><a href="/t">T</a></template><noscript><a href="/n">N</a></noscript><script>if (a < b) {}</script>',
    );
  });
});

describe('findElementById', () => {
  it('finds a nested element', () => {
    const html = '<main><section><div id="target">Content</div></section>';
    expect(getElementById(html, 'target').tagName).toBe('div');
  });

  it('returns the first element with that id', () => {
    const html = '<p id="target">First</p><p id="target">Second</p>';
    expect(serializeInnerHtml(getElementById(html, 'target'))).toBe('First');
  });

  it('returns undefined when no element has that id', () => {
    expect(findElementById(parseHtml('<p id="other"></p>'), 'target')).toBe(
      undefined,
    );
  });
});

describe('visitElements', () => {
  it('visits the descendant elements in document order', () => {
    const html =
      '<div id="target">Text<!-- comment --><p><a>Link</a></p><img></div>';
    expect(getVisitedTagNames(html)).toEqual(['p', 'a', 'img']);
  });

  it('visits SVG elements', () => {
    const html = '<div id="target"><svg><a><text>Link</text></a></svg></div>';
    expect(getVisitedTagNames(html)).toEqual(['svg', 'a', 'text']);
  });

  it('does not visit the content of template and noscript elements', () => {
    const html =
      '<div id="target"><template><a>T</a></template><noscript><a>N</a></noscript></div>';
    expect(getVisitedTagNames(html)).toEqual(['template', 'noscript']);
  });

  it('does not visit the node itself', () => {
    expect(getVisitedTagNames('<div id="target"></div>')).toEqual([]);
  });
});

describe('updateAttribute', () => {
  function updateLinks(html: string): string {
    const container = getElementById(html, 'target');
    visitElements(container, (element) =>
      updateAttribute(element, 'href', (href) => `https://example.com${href}`),
    );
    return serializeInnerHtml(container);
  }

  it('updates the attribute', () => {
    expect(updateLinks('<div id="target"><a href="/docs">Docs</a>')).toBe(
      '<a href="https://example.com/docs">Docs</a>',
    );
  });

  it('updates the xlink:href attribute of SVG links', () => {
    expect(
      updateLinks('<div id="target"><svg><a xlink:href="/docs">Docs</a></svg>'),
    ).toBe('<svg><a xlink:href="https://example.com/docs">Docs</a></svg>');
  });

  // TODO keep and update both attributes: cheerio only keeps the last one
  it('keeps only one of the href and xlink:href attributes of SVG links', () => {
    expect(
      updateLinks(
        '<div id="target"><svg><a xlink:href="/fallback" href="/docs">Docs</a></svg>',
      ),
    ).toBe('<svg><a href="https://example.com/docs">Docs</a></svg>');
  });

  it('keeps empty attributes as they are', () => {
    expect(updateLinks('<div id="target"><a href="">Empty</a>')).toBe(
      '<a href="">Empty</a>',
    );
  });

  it('does not add missing attributes', () => {
    expect(updateLinks('<div id="target"><a>No href</a>')).toBe(
      '<a>No href</a>',
    );
  });
});

describe('updateSrcsetUrls', () => {
  it('updates the URL of each candidate, keeping its descriptor', () => {
    expect(
      updateSrcsetUrls('a.png, b.png 2x, c.png 300w', (url) => `/img/${url}`),
    ).toBe('/img/a.png, /img/b.png 2x, /img/c.png 300w');
  });
});
