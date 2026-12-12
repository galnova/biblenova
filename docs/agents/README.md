# Review agents

Ten agents, each with one job. The agents themselves live in [.claude/agents/](../../.claude/agents/). They share the same rules (only the files you name, never commit, never edit Bible text or touch signing secrets, stay in their lane) and end with the same four-part report: Fixed, Not fixed, Out of scope, Check by hand.

## Screens and code

| Agent | Checks | Changes how the app looks or works? |
|---|---|---|
| [ui-structure](../../.claude/agents/ui-structure.md) | Code organization: duplicated logic, dead code, loose types, naming | No |
| [ui-design-system](../../.claude/agents/ui-design-system.md) | Matches the theme colors, shared styles and icons in light and dark mode; adds nothing new | Only to match the system |
| [ui-accessibility](../../.claude/agents/ui-accessibility.md) | TalkBack labels, touch targets, large text, contrast; lists what needs a device | Only to fix access |
| [ui-content](../../.claude/agents/ui-content.md) | The words: plain, clear, consistent, no em dashes. Never Bible text | Text only |
| [ui-performance](../../.claude/agents/ui-performance.md) | Start time, scrolling, bundle and app size, measured before and after | No |
| [ui-qa](../../.claude/agents/ui-qa.md) | Every flow on Android: search, saving, sharing, offline, back button, rotation | Fixes clear bugs only |

## Bible text, tests and the Play Store

| Agent | Checks | Changes how the app looks or works? |
|---|---|---|
| [bible-text](../../.claude/agents/bible-text.md) | Right translation, labeled right everywhere, complete, legal to ship; references resolve | Labels and reference handling only, never scripture |
| [test-writer](../../.claude/agents/test-writer.md) | Writes Jest tests for the app's logic; failing tests mark bugs | No (adds tests only) |
| [play-release](../../.claude/agents/play-release.md) | Signing, version numbers, SDK levels, permissions, size, Data safety; builds the release | Build settings only |
| [play-billing](../../.claude/agents/play-billing.md) | Purchases, unlocking, restoring, offline access, Play policy | Fixes clear bugs only; pricing is your call |

## When to run them

- **Automatic review switch** (in [CLAUDE.md](../../CLAUDE.md)): when it's ON, ui-structure, ui-design-system and ui-accessibility run after every edit to the app's code, and bible-text also runs when the change touches Bible data or reference handling.
- **Run by hand** (say "run ui-content on Settings.tsx"):
  - **ui-content** after writing or changing copy, and on the store listing text.
  - **bible-text** after changing the translation, the bundled text, the fetch script or the Verse of the Day list.
  - **test-writer** after fixing a bug in logic, so it stays fixed.
  - **ui-performance** before a release, or when a screen feels slow.
  - **ui-qa** after building a flow, and before every release.
  - **play-release** before every upload to Play.
  - **play-billing** whenever paid features or billing code change.

## Order for a full review before a release

1. ui-structure (clean code first, so later fixes land in the right place)
2. ui-design-system
3. ui-content
4. ui-accessibility (after copy is final, since labels come from it)
5. bible-text
6. test-writer
7. ui-performance
8. ui-qa (to test the app as it will ship)
9. play-billing (if the app sells anything)
10. play-release (last: build, sign and prepare the upload)

## Adding an agent

Copy [_template.md](_template.md) into `.claude/agents/`, name it `<job>.md`, set `name` to the same `<job>`, fill in the description and Job, keep the Rules and Report as they are, and add a row to a table above. Keep the template itself out of `.claude/agents/`, because Claude Code loads every file there as an agent.
