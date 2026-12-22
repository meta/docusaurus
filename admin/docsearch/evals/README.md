# Ask AI evals

Checks how well the Ask AI agent of [docusaurus.io](https://docusaurus.io) answers a few questions. The agent and its index are configured in the Algolia dashboard: run this before and after changing them.

See [problems.md](./problems.md) for the problems we know about.

## Run it

It only needs the Node.js version of the root `package.json`: no install, no build. From the root of the repository:

```bash
node admin/docsearch/evals/run.ts
```

It takes less than a minute, and overwrites [report.md](./report.md): use `git diff` to compare it with the previous setup.

It uses our public search key. Each run costs model tokens and counts as Algolia searches.

## How it works

It sends the questions of [questions.ts](./questions.ts) to the agent, 3 times each, with the same contextual filters as our website (language and docs version) and without the cache of Agent Studio.

No LLM judges the answers: [report.md](./report.md) explains the text checks we use instead. The full answers are in `answers.json` (not committed), with the searches of the agent and their results.

The answers vary: with the same setup, the total of a check can change by 4 or 5 from one run to the next. Ignore small differences.
