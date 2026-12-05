# Contributing to spec-bridge

Thanks for helping PMs and coding agents understand each other! Bug reports, new rules, new input formats
and better EARS rewrites are all welcome.

## Dev setup

```bash
git clone https://github.com/yashkkapilesh/spec-bridge && cd spec-bridge
node --version            # >= 20
npm test                  # node --test, no dependencies to install
npm run lint              # syntax + safety checks (scripts/lint.js)
node bin/spec-bridge.js demo
```

There are no runtime or dev dependencies. Please keep it that way. If you need a helper, write a small function.

## Project layout

| Path | What |
| --- | --- |
| `src/ingest.js` | Markdown / HTML / Google Docs / Notion normalisation and the line map |
| `src/parse.js` | heading classifier (`SECTION_PATTERNS`) and the PRD model |
| `src/ears.js` | deterministic EARS rewriter and scenario builder |
| `src/model.js` | IDs, story mapping, running the rules, summary |
| `src/rules/*.js` | **one gap rule per file** |
| `src/emit/speckit.js`, `src/emit/openspec.js` | output formats |
| `src/report/index.js` | terminal / md / json / html / sarif / svg / badge |
| `src/sync.js`, `src/blocks.js` | lock file, managed blocks, drift and merge |
| `src/mcp.js` | MCP server |
| `examples/` | example PRDs and **committed generated output** |

## Adding a gap rule

1. Create `src/rules/my-rule.js`:

   ```js
   /** @type {import('./types.js').Rule} */
   export default {
     id: 'my-rule',                    // kebab-case, stable: users reference it in config
     title: 'Human title',
     severity: 'blocker',              // or 'warning'
     scope: 'requirement',             // 'requirement' | 'metric' | 'story' | 'document'
     description: 'One sentence shown in SARIF and docs.',
     check(item, ctx) {
       // item: a compiled requirement ({ id, text, ears, criteria, ... }); ctx: { model, prd, config }
       if (!/\bsomething vague\b/i.test(item.text)) return [];
       return [{ message: 'What an agent would trip on.', suggestion: 'How the PM fixes it.', clarify: 'text for [NEEDS CLARIFICATION: ...]' }];
     },
   };
   ```

   Document-scope rules get `item = null`. They return findings with `itemId` (and optionally `line` and `related`).
2. Register it in `src/rules/index.js`.
3. Add positive **and** negative tests in `test/rules.test.js`.
4. Add a row to the rules table in `README.md`.
5. Run `npm run examples` if the example outputs change, and commit them (a test checks they are current).

Rules must be deterministic: no network, no randomness, no dates.

## Improving the parser or EARS rewriter

- New heading synonyms go in `SECTION_PATTERNS` in `src/parse.js`. Order matters: the first match wins.
- EARS rewriting lives in `src/ears.js` (`splitCondition` picks the pattern, `toResponse` builds the `SHALL` clause).
  Add a test in `test/ears.test.js` for every phrasing you fix.

## Adding an input format

Add detection and normalisation in `src/ingest.js`. Markdown exports must keep line numbers 1:1. Converted
formats (like HTML) must fill `lineMap` so findings point to the original file. Add a fixture under `test/fixtures/`.

## Pull requests

- Keep PRs focused. Include tests. `npm run check` must pass.
- Don't hand-edit the generated files in `examples/output*`. Regenerate them with `npm run examples`.
- Use conventional commit messages (`feat:`, `fix:`, `docs:` …).
