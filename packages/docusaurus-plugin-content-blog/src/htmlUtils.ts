/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {load, type Cheerio, type CheerioAPI} from 'cheerio';
import {parseSrcset, stringifySrcset} from 'srcset';

// cheerio doesn't export the types of the nodes it parses
type HtmlDocument = ReturnType<CheerioAPI['root']>[number];
export type HtmlElement = ReturnType<Cheerio<HtmlDocument>['find']>[number];
type HtmlParentNode = HtmlDocument | HtmlElement;

// Wraps the nodes of any parsed document with the cheerio API
const $ = load('');

export function parseHtml(html: string): HtmlParentNode {
  return load(html).root()[0]!;
}

export function serializeInnerHtml(node: HtmlParentNode): string {
  return $(node).html()!;
}

export function findElementById(
  node: HtmlParentNode,
  id: string,
): HtmlElement | undefined {
  return $(node).find(`#${id}`)[0];
}

export function visitElements(
  node: HtmlParentNode,
  visitor: (element: HtmlElement) => void,
): void {
  $(node)
    .find('*')
    .each((_, element) => visitor(element));
}

export function updateAttribute(
  element: HtmlElement,
  name: string,
  update: (value: string) => string,
): void {
  const value = element.attribs[name];
  if (value) {
    element.attribs[name] = update(value);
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
