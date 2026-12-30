/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {createSlugger, type Slugger, type SluggerOptions} from './slugger';

/**
 * The syntax to use for heading IDs.
 * - `classic` => `{#id}` (invalid MDX, but commonly supported)
 * - `mdx-comment` => `{/* #id * /}` (valid MDX)
 */
export type HeadingIdSyntax = 'classic' | 'mdx-comment';

/**
 * Parses custom ID from a heading. The ID can contain any characters except
 * `{#` and `}`.
 *
 * @param heading e.g. `## Some heading {#some-heading}` where the last
 * character must be `}` for the ID to be recognized
 * @param syntax which heading ID syntax to recognize
 */
export function parseMarkdownHeadingId(
  heading: string,
  syntax: HeadingIdSyntax = 'classic',
): {
  /**
   * The heading content sans the ID part, right-trimmed. e.g. `## Some heading`
   */
  text: string;
  /** The heading ID. e.g. `some-heading` */
  id: string | undefined;
} {
  // Classic syntax: {#my-id}
  if (syntax === 'classic') {
    const customHeadingIdRegex = /\s*\{#(?<id>(?:.(?!\{#|\}))*.)\}$/;
    const matches = customHeadingIdRegex.exec(heading);
    if (matches) {
      return {
        text: heading.replace(matches[0]!, ''),
        id: matches.groups!.id!.trim(),
      };
    }
  }
  // MDX comment syntax: {/* #my-id */}
  // Note: this is only used for the "write-heading-ids" CLI
  // The mdx loader is using a real MDX parser to find these comments
  else if (syntax === 'mdx-comment') {
    const mdxCommentHeadingIdRegex = /\s*\{\/\*\s*#(?<id>\S+)\s*\*\/\}$/;
    const mdxMatches = mdxCommentHeadingIdRegex.exec(heading);
    if (mdxMatches) {
      return {
        text: heading.replace(mdxMatches[0]!, ''),
        id: mdxMatches.groups!.id!.trim(),
      };
    }
  }
  // Unhandled cases, shouldn't happen
  else {
    throw new Error(`unknown heading id syntax '${syntax}'`);
  }
  return {text: heading, id: undefined};
}

/**
 * For our classic syntax, MDX v2+ now requires escaping { to compile: \{#id}.
 * See https://mdxjs.com/docs/troubleshooting-mdx/#could-not-parse-expression-with-acorn-error
 */
export function escapeMarkdownHeadingIds(content: string): string {
  const markdownHeadingRegexp = /(?:^|\n)#{1,6}(?!#).*/g;
  return content.replaceAll(markdownHeadingRegexp, (substring) =>
    // TODO probably not the most efficient impl...
    substring
      .replace('{#', '\\{#')
      // prevent duplicate escaping
      .replace('\\\\{#', '\\{#'),
  );
}

// Unwrap links
// "[ Hello](https://example.com) World " => "Hello world"
function getHeadingText(headingContent: string): string {
  return headingContent
    .replace(/\[(?<alt>[^\]]+)\]\([^)]+\)/g, (_match, p1: string) => p1)
    .trim();
}

function hasEmptySlug(headingText: string, maintainCase: boolean): boolean {
  return !createSlugger().slug(headingText, {maintainCase});
}

function addHeadingId(
  line: string,
  slugger: Slugger,
  maintainCase: boolean,
  syntax: HeadingIdSyntax,
  headingId: string | undefined,
): string | undefined {
  let headingLevel = 0;
  while (line.charAt(headingLevel) === '#') {
    headingLevel += 1;
  }

  const headingHashes = line.slice(0, headingLevel);

  const headingContent = line.slice(headingLevel).trimEnd();

  function getHeadingId() {
    if (headingId) {
      return headingId;
    }
    const headingText = getHeadingText(headingContent);

    // A shared slugger turns a repeated empty slug into "-1", "-2"..., so check
    // the base slug with a fresh one first.
    if (hasEmptySlug(headingText, maintainCase)) {
      return '';
    }

    return slugger.slug(headingText, {
      maintainCase,
    });
  }

  const id = getHeadingId();

  // A heading whose text has nothing to slugify (e.g. only emoji or
  // punctuation) gets an empty slug. Writing it would produce `{#}`, which is
  // not recognized as a heading ID, so the next run would append another one.
  // Return undefined so that the caller keeps the original line unchanged.
  if (!id) {
    return undefined;
  }

  const headingIdSuffix =
    syntax === 'mdx-comment' ? `{/* #${id} */}` : `{#${id}}`;

  return `${headingHashes}${headingContent} ${headingIdSuffix}`;
}

export type WriteHeadingIDOptions = SluggerOptions & {
  /** The target syntax to use for heading IDs. */
  syntax?: HeadingIdSyntax;
  /** Migrate the existing heading IDs to the target syntax */
  migrate?: boolean;
  /** Overwrite existing heading IDs by re-generating them from the text. */
  overwrite?: boolean;
};

/**
 * Takes Markdown content, returns new content with heading IDs written.
 * Respects existing IDs (unless `overwrite=true`) and never generates colliding
 * IDs (through the slugger).
 */
export function writeMarkdownHeadingId(
  content: string,
  options: WriteHeadingIDOptions = {},
): string {
  const {
    syntax = 'classic', // Maybe we'll want to change this default later?
    overwrite = false,
    migrate = false,
    maintainCase = false,
  } = options;

  // For now, we have 2 booleans (retro compatible)
  // but it could be useful to have a "mode" enum instead?
  if (overwrite && migrate) {
    throw new Error(
      'Heading ids can either be overwritten or migrated, not both at the same time',
    );
  }

  const lines = content.split('\n');
  const slugger = createSlugger();

  // Parse heading ID trying both syntaxes (classic first, then mdx-comment)
  function parseHeadingIdAnySyntax(heading: string) {
    const classic = parseMarkdownHeadingId(heading, 'classic');
    if (classic.id) {
      return classic;
    }
    return parseMarkdownHeadingId(heading, 'mdx-comment');
  }

  // If we can't overwrite existing slugs, make sure other headings don't
  // generate colliding slugs by first marking these slugs as occupied
  if (!overwrite) {
    lines.forEach((line) => {
      const parsedHeading = parseHeadingIdAnySyntax(line);
      if (parsedHeading.id) {
        slugger.slug(parsedHeading.id);
      }
    });
  }

  // In overwrite mode, headings with an empty slug are kept as is, along with
  // their existing ID: reserve it so that no other heading regenerates it.
  if (overwrite) {
    let inCodeBlock = false;
    lines.forEach((line) => {
      if (line.startsWith('```')) {
        inCodeBlock = !inCodeBlock;
      }
      if (inCodeBlock || !line.startsWith('##')) {
        return;
      }
      const parsedHeading = parseHeadingIdAnySyntax(line);
      if (
        parsedHeading.id &&
        hasEmptySlug(
          getHeadingText(parsedHeading.text.replace(/^#+/, '')),
          maintainCase,
        )
      ) {
        // The ID stays as written, so reserve it without lowercasing.
        slugger.slug(parsedHeading.id, {maintainCase: true});
      }
    });
  }

  let inCode = false;
  return lines
    .map((line) => {
      if (line.startsWith('```')) {
        inCode = !inCode;
        return line;
      }
      // Ignore h1 headings, as we don't create anchor links for those
      if (inCode || !line.startsWith('##')) {
        return line;
      }
      const parsedHeading = parseHeadingIdAnySyntax(line);

      // Preserve the line if id is already there, unless we migrate/overwrite
      if (parsedHeading.id && !overwrite && !migrate) {
        return line;
      }
      const headingId = overwrite
        ? undefined
        : migrate
          ? parsedHeading.id
          : undefined;

      return (
        addHeadingId(
          parsedHeading.text,
          slugger,
          maintainCase,
          syntax,
          headingId,
        ) ?? line
      );
    })
    .join('\n');
}
