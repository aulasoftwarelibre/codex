# Styles

- All styles live in `src/app/globals.css`: tokens for both themes, base styles and the classes of the shared components. No CSS modules, no stylesheet per component or screen, no CSS-in-JS.
- **Screens add no styles of their own.** They are built with the components in `src/components/ui/`. If one is missing, or lacks a variant, add it there, with its class in the stylesheet and its story in `stories/ui/`.
- In screens, use utilities only for one-off layout (`flex`, `gap-4`, `max-w-160`). Anything that repeats becomes a shared component.
- Colours, type sizes, radii and shadows always come from a token: `text-mut`, `bg-surf`, `text-13`, `rounded-12`, `shadow-card`. Never `[#0a6a42]`, `text-[13px]` or Tailwind's defaults (`slate-500`, `text-sm`, `md:`), which only the old HeroUI screens use and which disappear with HeroUI.
- Two breakpoints, both downwards: `tablet:` (900 px or less) and `phone:` (640 px or less).
- The components in `src/components/ui/` are the only ones that import React Aria Components. Screens import neither it nor HeroUI.
- The `bothThemes` decorator draws a story in light and dark. What opens in a portal (menus, dialogs) ignores it: use the theme switch of the toolbar.
- Forms: `Form` with the action, fields with `state` set to its form response, and `SubmitButton`. Each field shows the errors of its own `name`, and what was typed is kept after an error.
- What edits a list goes in a `SidePanel`, inside the `panel` of a `PanelLayout`. Give it a `key` when it changes to another item.
