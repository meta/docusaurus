/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {parse, serialize, type DefaultTreeAdapterTypes} from 'parse5';
import {parseSrcset, stringifySrcset} from 'srcset';

export type HtmlElement = DefaultTreeAdapterTypes.Element;
type HtmlParentNode = DefaultTreeAdapterTypes.ParentNode;

export function parseHtml(html: string): HtmlParentNode {
  return parse(html);
}

export function serializeInnerHtml(node: HtmlParentNode): string {
  return serialize(node);
}

export function findElementById(
  node: HtmlParentNode,
  id: string,
): HtmlElement | undefined {
  return descendantElements(node).find((element) =>
    element.attrs.some((attr) => attr.name === 'id' && attr.value === id),
  );
}

export function visitElements(
  node: HtmlParentNode,
  visitor: (element: HtmlElement) => void,
): void {
  for (const element of descendantElements(node)) {
    visitor(element);
  }
}

// Updates all the attributes of that name: SVG links can have both
// href and xlink:href, which parse5 both names "href"
export function updateAttribute(
  element: HtmlElement,
  name: string,
  update: (value: string) => string,
): void {
  for (const attribute of element.attrs) {
    if (attribute.name === name && attribute.value) {
      attribute.value = update(attribute.value);
    }
  }
}

export function updateSrcsetUrls(
  srcset: string,
  update: (url: string) => string,
): string {
  return stringifySrcset(
    parseSrcset(srcset).map((candidate) => ({
      ...candidate,
      url: update(candidate.url),
    })),
  );
}

function* descendantElements(node: HtmlParentNode): Generator<HtmlElement> {
  for (const child of node.childNodes) {
    if ('tagName' in child) {
      yield child;
      yield* descendantElements(child);
    }
  }
}
