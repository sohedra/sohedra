---
name: sohedra-unslop
description:
  Removes generated-looking code from a Sohedra diff or files (comments that restate the code,
  filler doc comments, defensive checks for impossible cases, one-caller helpers, code built before
  it's needed, vague names, compact code a reader has to decode) without changing behavior. Use as
  the last step of any change, or when asked to clean up, trim comments or remove slop.
metadata:
  internal: true
---

# Unslop

Scope is the diff (`git diff` against the base) unless you're given files. Behavior never changes:
the same tests pass before and after, and nothing public is renamed.

## What goes

Each pattern, with what replaces it.

**A comment that says what the next line does.** Delete it. If the line isn't clear without it,
rename something.

```ts
// Close the popup when Escape is pressed.
if (event.key === "Escape") close();
```

**A comment that explains the design:** what a value holds, where it's kept, which attribute it
lands on, who reads it. The code says that. Keep the one fact it can't show, in a line, or delete
the comment.

**A comment longer than three lines.** Cut it to the reason. An explanation that needs more goes in
a doc, a test title or the pull request. `pnpm lint` flags it in the primitives.

**A comment that narrates history or the task:** "Now we", "Updated to", "Fixed the bug where", "As
requested", a review round, a list number. Delete it. The pull request holds the history.

**A section banner** that isn't one of the numbered sections (`// ---- Helpers ----`, `// State`).
Delete it. Split the file by idea if it needs signposts.

**A doc comment that repeats the name.** `/** The value. */ value`. Say what the reader can't see:
the default, the unit, when it's called, what happens on change, what it refuses.

**A hedge or a sales word:** "robust", "seamless", "comprehensive", "simply", "just", "easily",
"ensure", "leverage", "utilize", "note that", "it's important to". Cut the word; if nothing is left,
cut the comment.

**A defensive check the types already rule out:** `if (!items) return` on `items: Item[]`, `?? []`
on a value that's never undefined, `try` around code that can't throw. Delete it. Narrow `unknown`
at a boundary instead.

**A cast or `!` with no reason.** Make the type right, or give it its `Boundary:` comment.

**A one-caller helper, or a wrapper that only renames.** Inline it, unless its name explains
something the call can't. A pure decision stays in its rules file even with one caller.

**A name that says nothing:** `data`, `result`, `item2`, `handleClick2`, `temp`, `flag`. Name what
it is: `highlightedItem`, `isOpen`, `onTriggerPress`. Names follow the word list in
`packages/primitives-core/GLOSSARY.md`.

**An option nobody passes,** a parameter with one value, a config object for one setting. Delete it.
The same goes for anything else built before it's needed: an interface only a test's stand-in also
fills, a type parameter with one type, a hook with an empty body, a message nobody receives. It
comes back with the code that uses it.

**An `untrack` where no reaction runs** (a teardown, a handler Svelte attaches, a constructor called
from component setup, a timer or promise callback). Delete it;
`packages/primitives-core/ARCHITECTURE.md` § Effects says where it counts.

**Logs, probes and commented-out code.** Delete them.

## Readable

Code is read more than it is written: one idea per line, every decision visible. Each pattern, with
its plain form.

**A conditional spread.** `{ ...base, ...(flag && { key }) }`. Build the object, then add the key in
an `if`. `scripts/readable-code.ts` checks it in the packages that opt in.

**A branch at the end of a line.** `if (ready) start(); else if (late) wait(); else stop();`, on one
line or three. Every branch and loop body gets braces; only a guard (`if (ready) return;`) stays on
its line. `scripts/readable-code.ts` checks it too.

**A chained assignment.** `a = b = undefined`. One assignment per line. oxlint: `no-multi-assign`.

**A nested ternary.** Use `if`/`else`, or a `switch` over the union. oxlint: `no-nested-ternary`.

**`&&` or `||` for a side effect.** `ready && start()`. Write an `if`. oxlint:
`no-unused-expressions`.

**Optional chaining that hides a decision.** `this.next?.clear()` three times in a row. If the value
can be missing, say so once: `if (this.next !== undefined) { … }`. If it can't, fix the type.

**A loop over a literal to save a line.** `for (const tree of [a, b]) tree.clear()`. Call a named
method twice: `this.remove(a); this.remove(b)`.

**A clever expression with no name.** A `reduce`, a long chain or a boolean of four terms. Give the
step a name (`const isFirstPatchOfMount = …`), or write the loop.

**Out of reading order.** Put a class's public methods first and its private ones after, and the
main path before the edge cases.

## Structure

Slop that reads well line by line. When a fix reaches beyond the diff, propose it and don't make it.

**A helper that already exists.** Search for what it does before you write one, and use what's
there. Two callers that only look alike keep their own code.

**A function that answers and changes something.** `patchToShow()` that also drops a tree. Split it:
one function answers, the other is named for what it does.

**The same check in several places.** Check outside data (a message, a file, a host's event) once,
where it enters, and give it a type there. The code after that trusts the type.

**A test that rebuilds what it tests.** A test that wires the parts together by hand proves its own
wiring. Run the real code and fake only what's outside it: the engine, the network, the clock.

**A rule kept for its own sake.** A lint rule or check says which bug it prevents. If code is
written only to satisfy it, propose dropping the rule.

## What stays

- A comment that says why, in three lines at most: a browser or engine bug and where, a trade-off, a
  link to the test that pins the behavior.
- The numbered section markers of parts and stores, and the comment above every effect and `watch`.
- `@workaround` tags, `Boundary:` comments and `TODO(refactor)`.
- Doc comments on every public API, every part's `@component`, every exported function, every public
  store member and every field of a `…StoreProps`, `…StoreDeps` and `…Options` type. Make them say
  more; don't delete them.

## Steps

1. List what you'll change, by file, before touching anything.
2. Make the changes.
3. Run `pnpm lint`, `pnpm format:check`, `pnpm -F <package> check` and `pnpm test:affected`. Check
   exit codes.
4. Delete each comment left in the diff and reread the code. If it still reads right, leave it
   deleted.
5. Read each changed function aloud, as sentences. Wherever you pause to decode, rewrite it in the
   plain form above.
6. Read the diff once more. Revert any change that doesn't make the code easier to read.
7. If one pattern showed up in three or more files, propose a check for it in `scripts/` (wired into
   `scripts/check-repo.ts`).
