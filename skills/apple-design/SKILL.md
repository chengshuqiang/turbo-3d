---
name: apple-design
description: Apply Apple Human Interface Guidelines-inspired design principles to this Vue 3 browser-based 3D modeling workspace without copying Apple-owned assets or native UI.
---

# Apple-Inspired Design Skill

This is a project-specific design aid, not an Apple-published or Apple-endorsed skill. It independently summarizes public Human Interface Guidelines (HIG) ideas for this browser-based 3D editor. Follow the links in the Sources section for authoritative guidance.

## Use this skill when

- Designing or revising the 3D Studio workspace, project library, authentication screens, or editor controls.
- Reviewing visual hierarchy, typography, color, motion, responsive layout, or accessibility.
- Adding interaction states, dialogs, empty states, tooltips, or onboarding.

Read `AGENTS.md` and `skills/browser-3d-studio/SKILL.md` as well. This skill guides visual and interaction design; it does not override product requirements, accessibility requirements, existing engineering conventions, or the shared theme tokens.

## Product context

3D Studio is a focused, browser-based modeling workspace built with Vue 3, Element Plus, and Three.js. It is primarily a desktop productivity tool used with a keyboard and pointing device, but must remain understandable and usable at smaller viewport sizes and with assistive technology.

Keep the model viewport central. Organize controls around the user's task: project actions, object hierarchy, viewport tools, and selected-object properties. Avoid turning the editor into a marketing page or imitating a native Apple application.

## Design principles

### Clear hierarchy and purposeful simplicity

- Give every visible control a clear task. Remove decoration that competes with the model or obscures the next action.
- Group related actions and properties; use alignment, spacing, labels, and restrained surface changes to communicate hierarchy.
- Keep the object viewport visually dominant. Panels and overlays should support editing without hiding important model content.
- Prefer progressive disclosure for infrequent or advanced settings instead of presenting every option at once.
- Use familiar browser and desktop conventions. Keep project identity, save state, object selection, and the active transform mode easy to find.

### Agency and trust

- Make interaction outcomes clear: show selected, active, disabled, loading, saved, and error states.
- Make non-destructive exploration easy. Confirm destructive or data-loss actions and provide a clear way to cancel.
- Never display controls that appear functional but do nothing. If an action is unavailable, disable it with an explanation or omit it.
- Communicate local data behavior accurately; never imply cloud storage or automatic recovery unless implemented.

### Layout and surfaces

- Preserve the established editor structure: project/header actions, object list, central 3D viewport, and properties inspector.
- Use the existing CSS variables and Element Plus patterns. Do not introduce a competing color palette, arbitrary spacing scale, or unrelated global styles.
- Distinguish toolbars and inspectors from the viewport using subtle surface and border contrast. Avoid heavy shadows, excessive gradients, decorative blur, and glass effects.
- If an overlay sits above the viewport, keep its text legible and avoid covering the selected model or transform handles.
- On narrow screens, prioritize the viewport and make secondary panels scrollable or collapsible; do not simply shrink controls until labels become unreadable.

### Color and typography

- Preserve the project's semantic theme variables (`--primary-color`, `--success-color`, `--warning-color`, `--error-color`, text, background, and border tokens).
- Use color consistently: primary color for the main action or active tool, semantic colors for status, and neutral surfaces for supporting UI.
- Never communicate selection, visibility, errors, or success by color alone; add text, icons, labels, or shape changes.
- Maintain readable text and control contrast. Check normal and disabled states, focus rings, and text over viewport overlays.
- Keep a restrained type hierarchy with the current system font stack and Element Plus typography. Avoid thin weights and tiny labels for important controls.
- Do not bundle or redistribute San Francisco fonts, SF Symbols, Apple logos, screenshots, or other Apple assets. Use platform system-font fallbacks only where available and use properly licensed assets for anything shipped.

### Interaction and feedback

- Give pointer and keyboard users equivalent access to core actions. Keep visible focus indicators and meaningful accessible names.
- Show the active transform mode and expose real keyboard shortcuts in labels or help text only when those shortcuts are implemented.
- Keep hover/focus/pressed feedback consistent and subtle. Avoid surprising animation; honor `prefers-reduced-motion` for nonessential motion.
- Use specific, concise feedback for save, load, delete, validation, and rendering errors. Preserve entered values when recovery is possible.
- Use confirmations for destructive actions and unsaved-work loss; make the safe choice easy to identify.

### 3D workspace details

- Keep the scene readable: use the existing grid, axes, lighting, and selection outline as aids, not decoration.
- Ensure a selected object is distinguishable in both the object list and viewport. Transform gizmos must not obscure object properties or appear active for hidden objects.
- Pair direct manipulation with numeric position, rotation, scale, and geometry fields so precise editing remains possible.
- Describe mouse gestures and keyboard shortcuts in concise helper text. Do not rely on color-coded axes alone; retain axis labels or other available cues.
- Empty, initializing, WebGL-unavailable, and failed-render states must explain what happened and what the user can do next.

## Review checklist

- Is the model viewport still the primary content?
- Can a first-time user identify the active object and available actions?
- Do active, focus, disabled, loading, saved, and error states remain distinguishable without color alone?
- Can core editing tasks be completed with keyboard and pointing device?
- Do layouts remain legible at smaller widths and with browser zoom?
- Are animations restrained and compatible with reduced-motion preferences?
- Are all icons, fonts, and imagery original, system-provided, or properly licensed?
- Does the change preserve the existing theme, Vue/Element Plus conventions, and engineering Skill?

## Sources

These public Apple HIG pages informed this summary; consult them for platform-specific details:

- [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)
- [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles)
- [Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- [Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Color](https://developer.apple.com/design/human-interface-guidelines/color)
- [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
