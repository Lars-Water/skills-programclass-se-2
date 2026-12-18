# React Review Criteria

> **How to use this file:** Each criterion below is a single check the review skill runs against
> frontend code. To add a new criterion, copy the template at the bottom and fill it in.
>
> **Category keys** (`id`) must be stable — they are used in the review log for trend tracking.

---

## default-exports

| | |
|---|---|
| **What** | React components and hooks use `export default` instead of named exports. |
| **Why** | Named exports make imports easily searchable/greppable across the codebase, enforce consistent naming across import sites, avoid silent renames, and improve refactoring and tree-shaking support. |
| **Detection** | Search `.tsx` and `.ts` files for `export default`. Ignore `export default` in config files (`vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, etc.) and in files that re-export from `index.ts` barrel files. |
| **Example** | ❌ `export default function AppHeader() {…}` · ✅ `export const AppHeader = () => {…}` or `export function AppHeader() {…}` |
| **Source** | PR #277, PR #313 |

---

## jsx-file-extension

| | |
|---|---|
| **What** | React component files use the `.jsx` extension instead of `.tsx`. |
| **Why** | The frontend codebase is standardized on TypeScript. Using `.tsx` ensures full type safety, prevents untyped JSX props, and maintains consistency across all UI modules. |
| **Detection** | Check if any added or modified files have a `.jsx` extension. Ignore files marked for deletion. |
| **Example** | ❌ `AnalyticsPage.jsx` · ✅ `analytics-page.tsx` |
| **Source** | PR #291 |

---

## hardcoded-colors

| | |
|---|---|
| **What** | CSS modules contain hardcoded color values (hex, rgb, rgba, hsl) instead of Beagle design-system tokens. |
| **Why** | The application UI conforms to the UWV Beagle design system. Design tokens (CSS custom properties like `var(--border-divider)`, `var(--background-cloudy)`) ensure visual consistency, accessibility compliance, and correct theme and token updates. |
| **Detection** | In `.css` and `.module.css` files, search for patterns: `#[0-9a-fA-F]{3,8}`, `rgb(`, `rgba(`, `hsl(`, `hsla(`. Ignore values inside comments. Also ignore standard layout values `#fff`, `#000`, `transparent`, `inherit`, `currentColor` where appropriate. |
| **Example** | ❌ `color: #6b7280;` · ✅ `color: var(--text-body-secondary);` |
| **Source** | PR #291 |

---

## ternary-to-null

| | |
|---|---|
| **What** | Conditional rendering uses `condition ? <Component /> : null` instead of `condition && <Component />`. |
| **Why** | `condition && <Component />` with a boolean expression is standard concise React syntax for guard rendering. Ternaries are intended for branching between two non-null elements. |
| **Detection** | In `.tsx` files, search for patterns like `: null` or `: undefined` inside JSX conditional expressions (`? <` … `: null`). |
| **Example** | ❌ `{isLoading ? <Spinner /> : null}` · ✅ `{isLoading && <Spinner />}` |
| **Source** | PR #285 |

---

## inline-jsx-logic

| | |
|---|---|
| **What** | Complex logic (multi-line data transformations, formatting, string splitting, or chained array methods) is inlined directly inside JSX return trees instead of being extracted to a helper function or hook. |
| **Why** | Inlining non-trivial transformations in JSX reduces component readability, mixes rendering structure with business logic, and prevents unit testing the logic in isolation. |
| **Detection** | In `.tsx` files, inspect multi-line expressions inside JSX `{ ... }` blocks that contain multiple chained method calls (e.g. `.split()`, `.replace()`, `.slice()`, `.map()`, `.filter()`) spanning 3+ lines. |
| **Example** | ❌ Inline: `{doc.url?.split("#")[1]?.replace(/-/g, " ").slice(0, 70) + (hash.length > 70 ? "…" : "")}` · ✅ Extracted: `const subtitle = getCitationSubtitle(doc, t("fixed.Page"))` |
| **Source** | PR #275, PR #277 |

---

## verbose-comments

| | |
|---|---|
| **What** | Code carries comments or docstrings instead of being self-explanatory. The default for this frontend is **no comments**: the code must read clearly on its own through small, single-purpose functions and clear, descriptive names for variables, functions, components, and CSS selectors/properties. |
| **Why** | Frontend code changes often, and comments drift out of sync, add noise, and become misleading. Readable code is the documentation. Favour extracting a well-named helper or renaming a variable over writing a comment that explains what the code does. |
| **Detection** | Flag any comment or docstring in `.tsx`/`.ts`/`.jsx`/`.js`/`.css`/`.module.css`/`.scss` files. For TS/JS: make the code self-explanatory (extract a named function, rename the variable/function) and delete the comment. For CSS: delete the comment; rename a class if intent was unclear. The only acceptable survivors are comments capturing genuinely non-obvious *why* (an external constraint, workaround, or gotcha the code itself cannot express) — never a restatement of *what* the code does. |
| **Example** | ❌ `// Shared state the layout hands to its child pages` above an interface · ❌ `/** Beagle icon name shown before the label. */` · ❌ `/* Nudge into composer padding */` in a CSS module · ✅ Delete the comment; let a clear name like `AnalyticsContextValue` or `iconName` speak for itself · ✅ Keep only: `// Safari rounds this up, so subtract 1px` |
| **Source** | PR #273, PR #275, PR #438 |

---

## follow-existing-conventions

| | |
|---|---|
| **What** | New or changed code introduces a convention that is not the dominant one already used in the surrounding codebase, instead of following what is already there. Covers import style, file/naming conventions, state-sharing mechanisms, and similar structural choices. |
| **Why** | Consistency is more valuable than any individual preference. Introducing a competing convention fragments the codebase, surprises reviewers, and forces everyone to learn a second way of doing the same thing. Match the existing pattern; do not invent a new one. |
| **Detection** | Compare the change against neighbouring files and the dominant pattern in the codebase. Examples: path-alias `@/…` imports where sibling files predominantly use relative `../…` imports; a new state-passing mechanism (e.g. router Outlet context) where a React Context provider is the established pattern; a new file-naming scheme that differs from the rest of the directory. |
| **Example** | ❌ `import { NAV_ITEMS } from "@/logic/nav-config"` in a module whose siblings use `../../logic/nav-config` · ✅ Use the relative import to match the surrounding files · ❌ Inventing a bespoke sharing mechanism when `context/UserContext.tsx` already sets the pattern · ✅ Mirror the existing context pattern |
| **Source** | PR #438 (admin sidebar) |

---

## dead-references

| | |
|---|---|
| **What** | Imports, file references, route paths, configuration keys, or script names in code/docs that point to non-existent targets. |
| **Why** | Dead references indicate incomplete refactoring, confuse developers reading the code, and can cause runtime errors or broken documentation. |
| **Detection** | Check imports referencing removed modules, or documentation/comments mentioning deleted paths, scripts, or superseded functions. |
| **Example** | ❌ Import from a removed file · ❌ Documentation referencing a deleted script or outdated component name |
| **Source** | PR #273 |

---

## Template for Adding New Criteria

Copy this block and fill it in:

```markdown
## your-criterion-id

| | |
|---|---|
| **What** | One sentence describing the issue. |
| **Why** | Objective rationale for why this standard exists. |
| **Detection** | Concrete pattern, grep expression, or heuristic used to detect it. |
| **Example** | ❌ Bad · ✅ Good |
| **Source** | PR #NNN (context or reference) |
```
