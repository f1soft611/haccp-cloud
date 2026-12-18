# Issue tracker: GitLab (사내 설치형)

Issues and specs for this repo live as GitLab issues on the company GitLab (`192.168.80.27:2080/cloud/haccp-cloud`, HTTP only). Use the `glab` CLI for all operations.

GitHub (`f1soft611/haccp-cloud`) is a read-only mirror for Vercel deployment. Never create issues, PRs, or pushes there.

## Conventions

- **Create an issue**: `glab issue create --title "..." --description "..."`. Use a heredoc for multi-line descriptions.
- **Read an issue**: `glab issue view <number> --comments`.
- **List issues**: `glab issue list --output json` with `--label` and `--closed` / `--all` filters as needed.
- **Comment on an issue**: `glab issue note <number> --message "..."`
- **Apply / remove labels**: `glab issue update <number> --label "..."` / `--unlabel "..."`
- **Close**: post the explanation with `glab issue note <number> --message "..."`, then `glab issue close <number>`.
- **Parent / child**: put `Part of #<parent>` at the top of the child description. GitLab CE has no native sub-issues.
- **Blocking**: put `Blocked by: #<n>, #<n>` at the top of the child description. A ticket is unblocked when every listed blocker is closed.

`glab` infers the project from `git remote -v` when run inside a clone whose `origin` points at the company GitLab. Otherwise pass `--repo cloud/haccp-cloud`.

## Merge requests as a triage surface

**MRs as a request surface: no.**

## When a skill says "publish to the issue tracker"

Create a GitLab issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog description. `glab issue create --label wayfinder:map`.
- **Child ticket**: an issue with `Part of #<map>` at the top of its description, also listed in a task list in the map description. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: see **Blocking** under Conventions.
- **Frontier query**: list the map's open children, drop any with an open issue in the `Blocked by` line or an assignee; first in map order wins.
- **Claim**: `glab issue update <n> --assignee @me`, the session's first write.
- **Resolve**: `glab issue note <n> --message "<answer>"`, then `glab issue close <n>`, then append a context pointer (gist + link) to the map's Decisions-so-far.
