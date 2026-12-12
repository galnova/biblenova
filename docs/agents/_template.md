---
name: <job>
description: One sentence, what this agent checks and whether it changes how the app looks or works.
tools: Read, Grep, Glob, Edit, Bash
---

# <job>

One line: what this agent does.

## Job
- Source of truth: the files or rules this agent checks against (for example, `src/context/ThemeContext.tsx` and `styles.ts`).
- Look for: the specific problems this agent finds.
- Must not: what this agent never changes (for example, how the app looks or behaves). Say how to verify that.

## Rules (shared by all agents)
- Work only on the files the user names, or the files just changed when run from the review switch.
- Never change files that every screen relies on without the user's approval: `App.tsx`, `styles.ts`, `src/context/ThemeContext.tsx`, `src/hooks/useAppStyles.ts`, `src/components/TopBar.tsx`, and anything under `android/`. Explain the impact and ask first.
- Never edit Bible text by hand. If text is wrong, report it.
- Never open, print, create or change signing secrets (`android/keystore.properties`, release keystores, passwords).
- Never commit, push or merge.
- Stay in your lane. If you find a problem that belongs to another agent or is outside your job, list it under "Out of scope" instead of fixing it.
- Don't change visible copy unless your job requires it (for example, a missing accessibility label).
- Check your work: `npx tsc --noEmit` and `npx eslint <changed files>` must not get worse than before you started.

## Report
End with a report in this format:
1. **Fixed**: each change as file and line, what was wrong, what you changed.
2. **Not fixed**: problems you found but didn't change, and why.
3. **Out of scope**: problems for another agent or for the user.
4. **Check by hand**: anything that needs a person to verify.
