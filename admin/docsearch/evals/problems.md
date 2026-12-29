# Ask AI problems

Current problems of the Ask AI agent of [docusaurus.io](https://docusaurus.io), last checked on 2026-12-22. See [#13361](https://github.com/meta/docusaurus/pull/13361) for the history and the problems already fixed.

- Agent: `7ffbe201-3556-4bd1-b252-022b0ea594c4`
- Index: `Docusaurus Crawler v2 - Markdown Index`
- Settings: the agent gets 10 results per search and can't add its own filters. The index has `removeWordsIfNoResults: 'allOptional'`

Most bad answers come from the search. We ran the [evals](./README.md) 3 times: 39 of the 207 answers miss the expected fact, and in 30 of them, the fact wasn't in the search results of the agent.

The examples search the index directly, so the results are always the same. They use this function, which prints the number of hits and their URLs:

```bash
search() {
  curl -s 'https://X1Z85QJPUV-dsn.algolia.net/1/indexes/Docusaurus%20Crawler%20v2%20-%20Markdown%20Index/query' \
    -H 'X-Algolia-Application-Id: X1Z85QJPUV' \
    -H 'X-Algolia-API-Key: bf7211c161e8205da2f933a02534105a' \
    -d "$1" \
    | jq -r '"\(.nbHits) hits", (.hits | to_entries[] | "\(.key + 1) \(.value.url)")'
}
```

## 1. Some docs pages are missing from the index

These pages are live, and in our regular search index `docusaurus-2`, but not in the Markdown index:

| Page | Missing from |
| --- | --- |
| [/docs/deployment](https://docusaurus.io/docs/deployment) | The 12 released versions. The unreleased docs have it (`/docs/next/deployment`), split into several pages |
| [/docs/markdown-features](https://docusaurus.io/docs/markdown-features) | All the versions we checked: next, 3.10.2, 3.9.2 and 2.x |
| [/docs/playground](https://docusaurus.io/docs/playground) | Same |
| [/fr/docs/cli](https://docusaurus.io/fr/docs/cli) | Same, only in French |

The first 3 are missing in our 5 languages, so it doesn't look like a random crawl failure.

The deployment page matters the most: the eval "How do I deploy my site to GitHub Pages?" fails every time.

"Choosing a hosting provider" is a heading of this page. This search only returns unrelated pages:

```bash
search '{
  "query": "Choosing a hosting provider",
  "facetFilters": ["language:en", "docusaurus_tag:docs-default-3.10.2"]
}'
```

With `docs-default-current` instead of `docs-default-3.10.2`, it returns a single hit, the right one: `/docs/next/deployment#choosing-a-hosting-provider`.

The crawler finds these pages but fails on them. The URL inspector shows this error for `/docs/markdown-features`:

> Extractor record duplicate error: Multiple records for Docusaurus Crawler v2 - Markdown Index have the same objectID: https://docusaurus.io/docs/markdown-features#0

The `objectID` seems to be `<page URL>#<heading id>#<part>`. This page and `/docs/playground` have several headings without an `id`, in the React components they display, so their records probably get the same `objectID`.

This doesn't explain the other 2 pages: only their main title has no `id`, as on the pages that work. `/docs/deployment` is also marked as failed, but we haven't looked at its error yet.

**Question:** can the crawler generate a unique `objectID` for headings without an `id`? And why do the other 2 pages fail?

## 2. Changelogs and blog posts rank above the docs

The agent gets 10 results per search, and the page with the answer is often below. For "Which Node.js version is required?", the answer is in the [installation page](https://docusaurus.io/docs/installation#requirements), in 15th position for this search of the agent. The first result is the changelog of 2.0.0-alpha.37:

```bash
search '{
  "query": "Node.js version required install prerequisites",
  "facetFilters": [
    "language:en",
    [
      "docusaurus_tag:default",
      "docusaurus_tag:docs-default-3.10.2",
      "docusaurus_tag:docs-community-current",
      "docusaurus_tag:docs-docs-tests-current",
      "docusaurus_tag:docs-infima-current"
    ]
  ]
}'
```

The agent then answers from the v3 migration guide or a release blog post, sometimes with the wrong version. In Portuguese, 2 of 9 answers say 18.0 instead of 20.0.

**Question:** how can we rank the docs above changelogs and blog posts?

## 3. A single bad result hides the right page

The index only returns pages with all the words of the search. We set `removeWordsIfNoResults: 'allOptional'`, but it only applies when there are 0 hits. When an unrelated page has all the words, the right page is still missing.

This search only returns 2 hits, a release blog post and an old changelog, without the installation page:

```bash
search '{
  "query": "required Node.js version Docusaurus",
  "facetFilters": [
    "language:en",
    [
      "docusaurus_tag:default",
      "docusaurus_tag:docs-default-3.10.2",
      "docusaurus_tag:docs-community-current",
      "docusaurus_tag:docs-docs-tests-current",
      "docusaurus_tag:docs-infima-current"
    ]
  ]
}'
```

**Question:** is there a better setting for the long searches of an agent, like making some words always optional?

## 4. The agent searches in English on translated pages

It translates almost all the questions into English before searching, but our translated pages mix both languages. Pages that are really translated can then be hard to find.

For example, in Korean, this search in English only returns 3 hits, without the [versioning page](https://docusaurus.io/ko/docs/versioning):

```bash
search '{
  "query": "release new version docs versioning",
  "facetFilters": [
    "language:ko",
    [
      "docusaurus_tag:default",
      "docusaurus_tag:docs-default-3.10.2",
      "docusaurus_tag:docs-community-current",
      "docusaurus_tag:docs-docs-tests-current",
      "docusaurus_tag:docs-infima-current"
    ]
  ]
}'
```

With `새 버전 문서 버전 관리` (new version, docs versioning) instead, the versioning page is the first result.

Searching only in the language of the visitor isn't enough either: some pages are not translated. We could ask the agent to search in both languages, in its prompt. We haven't tried it yet.

For the eval "How do I release a new version of my docs?", 7 of 9 answers give the command in English, but only 3 of 9 in Korean.

**Question:** what do you recommend for partially translated sites?

## 5. The index contains our test pages

97 of the 845 English records that are not in the docs come from [/tests](https://docusaurus.io/tests), the pages we use to test Docusaurus. They are not in `docusaurus-2`.

```bash
search '{
  "query": "tests",
  "facetFilters": ["language:en", "docusaurus_tag:default"]
}'
```

**Question:** can the crawler skip `/tests/**`?

A smaller problem of the same kind: the docs home page is indexed twice, as `/docs` and `/docs/`. Both can take a place in the 10 results of the agent, as in the example of problem 2.

## 6. The agent finds the right page, but not the right section

Search results are sections of a page. The agent can get a section that doesn't have the answer, without knowing that another section has it. Its answer is then incomplete.

For "How do I release a new version of my docs?", the answer is the `docs:version` command, in the section [Tagging a new version](https://docusaurus.io/docs/versioning#tagging-a-new-version). This search of the agent returns the right page in 2nd position, but not this section:

```bash
search '{
  "query": "docs versioning release a new version",
  "facetFilters": [
    "language:en",
    [
      "docusaurus_tag:default",
      "docusaurus_tag:docs-default-3.10.2",
      "docusaurus_tag:docs-community-current",
      "docusaurus_tag:docs-docs-tests-current",
      "docusaurus_tag:docs-infima-current"
    ]
  ]
}'
```

We tried the 76 searches the agent did for this question, in English and Korean: 41 have the page in the first 10 results, but only 13 have the section.

**Question:** can the agent read the whole page once it has found it, or get the other sections of the page?
