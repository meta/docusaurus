/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {Locale} from './questions.ts';

// Very common words, or the characters of the languages with their own script
const LanguageMarkers: Record<Locale, RegExp> = {
  en: anyWord('the|and|to|is|of|for|with|you|your'),
  fr: anyWord('le|les|des|du|et|est|une|pour|dans|vous'),
  'pt-BR': anyWord('o|os|da|e|é|em|uma|para|não|você'),
  ko: /\p{Script=Hangul}/gu,
  'zh-CN': /\p{Script=Han}/gu,
};

export function detectLanguage(markdown: string): Locale | undefined {
  const prose = extractProse(markdown);
  const locales = Object.keys(LanguageMarkers) as Locale[];
  const countMarkers = (locale: Locale) =>
    prose.match(LanguageMarkers[locale])?.length ?? 0;
  return locales
    .filter((locale) => countMarkers(locale) > 0)
    .toSorted((a, b) => countMarkers(b) - countMarkers(a))[0];
}

// \b doesn't support accents
function anyWord(words: string): RegExp {
  return new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'giu');
}

// Link texts are often page titles, in the language of the website
function extractProse(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/https?:\/\/\S+/g, '');
}
