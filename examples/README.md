# Examples

| Input | What | Output |
| --- | --- | --- |
| [`prd-team-invites.md`](prd-team-invites.md) | Realistic Markdown PRD for a fictional "Team Invites & Roles" feature, with typical gaps left in on purpose | [`output/`](output) |
| [`prd-saved-searches.html`](prd-saved-searches.html) | Google Docs "Download → Web page (.html)" style export | [`output-html/`](output-html) |
| [`github-workflow.yml`](github-workflow.yml) | GitHub Action usage | n/a |

`output/` is exactly what `spec-bridge convert ../prd-team-invites.md --target both --out examples/output` writes:

- `specs/001-team-invites-and-roles/spec.md`: Spec Kit
- `openspec/changes/add-team-invites-and-roles/`: OpenSpec proposal, tasks, and one delta spec per capability
- `.spec-bridge/lock.json`: hashes used by `spec-bridge sync`
- `gap-report.{md,html,json,sarif}` and `card.svg`

Regenerate everything with `npm run examples`. A test fails if these files are stale.

Try drift detection on a copy:

```bash
cp -r examples /tmp/sb-examples && cd /tmp/sb-examples/output
sed -i 's/after 7 days/after 14 days/' ../prd-team-invites.md
npx spec-bridge sync            # shows FR-005 changed on the PRD side
npx spec-bridge sync --write    # regenerates it; developer edits elsewhere are kept
```
