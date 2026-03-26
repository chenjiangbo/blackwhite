# Design System Document: AI Gateway Console

## 1. Overview & Creative North Star
**Creative North Star: The Kinetic Obsidian Lab**

This design system moves away from the "cluttered dashboard" trope and toward a high-performance, precision instrument. We treat the interface not as a collection of boxes, but as a seamless, monolithic slab of dark glass. The aesthetic is **Kinetic Obsidian**: a deep, multi-layered environment where information density is high, but visual noise is non-existent.

To break the "template" look, we utilize **Intentional Asymmetry**. We pair expansive, airy global headers with hyper-dense, monospace data grids. We reject the standard 1px border in favor of **Tonal Carving**—using light and shadow to define space, making the UI feel like it was machined from a single block of slate rather than assembled from components.

---

2. Colors & Surface Architecture

### The Palette
We utilize a monochromatic base of deep charcoals to allow the "Vibrant Status" accents to communicate with surgical precision.

- **Surface (Primary):** `#131313` (The Void)
- **Primary (Action):** `#b4c5ff` (Sapphire Glow)
- **Success (Tertiary):** `#73d8c7` (Emerald)
- **Error:** `#ffb4ab` (Ruby)
- **Warning/Pending:** Amber (derived from `secondary-fixed-dim`)

### The "No-Line" Rule
**Borders are prohibited for sectioning.** To define a sidebar or a header, do not use a stroke. Instead, use a background shift. 
- **Main Canvas:** `surface`
- **Sidebar/Navigation:** `surface_container_low`
- **Global Filter Bar:** `surface_container_high`
- **Active Row/Element:** `surface_bright`

### Surface Hierarchy & Nesting
Treat the UI as a series of nested physical layers. 
1. **Level 0 (Base):** `surface_container_lowest` (#0e0e0e) for the background.
2. **Level 1 (Panels):** `surface` (#131313) for primary work areas.
3. **Level 2 (In-Panel Cards):** `surface_container` (#201f1f) for grouping content.
4. **Level 3 (Pop-overs):** `surface_container_highest` (#353534) for floating elements.

### The "Glass & Gradient" Rule
To add "soul" to the technical environment, use **Glassmorphism** for side drawers and floating tooltips. 
- **Effect:** Apply `surface_container_high` at 80% opacity with a `24px` backdrop-blur. 
- **Signature Gradient:** Main Action CTAs should use a subtle linear gradient from `primary` (#b4c5ff) to `primary_container` (#0f62fe) at a 135-degree angle to create depth.

---

## 3. Typography
The typography strategy balances the human (Inter) with the machine (JetBrains Mono).

| Level | Token | Font | Size | Character |
| :--- | :--- | :--- | :--- | :--- |
| **Display** | `display-lg` | Inter | 3.5rem | Light, -0.02em tracking. |
| **Headline** | `headline-sm` | Inter | 1.5rem | Semi-bold, high-contrast. |
| **Title** | `title-sm` | Inter | 1.0rem | Medium, for UI labels. |
| **Code** | `body-md` | Monospace | 0.875rem | For JSON and Logs. |
| **Label** | `label-sm` | Space Grotesk | 0.6875rem | All-caps, technical metadata. |

**Editorial Note:** Use `label-sm` (Space Grotesk) for all secondary metadata (e.g., timestamps, API keys). This provides a "blueprint" feel that separates technical data from UI instructions.

---

## 4. Elevation & Depth

### The Layering Principle
Depth is achieved through **Tonal Layering**. If an element needs to feel "higher" in the hierarchy, move it up the `surface_container` scale. Never use a drop shadow to separate two adjacent panels; use a 1-step shift in background hex value.

### Ambient Shadows
Shadows are reserved only for "floating" objects (modals, context menus). 
- **Specs:** `0px 24px 48px rgba(0, 0, 0, 0.5)`. 
- **Tinting:** The shadow must be tinted with the `surface_container_lowest` color to ensure it feels like a natural occlusion of the background.

### The "Ghost Border" Fallback
Where separation is functionally required (e.g., in a high-density data table header), use a **Ghost Border**: `outline_variant` (#424656) at **15% opacity**. This provides a "whisper" of a line that guides the eye without cluttering the composition.

---

## 5. Components

### Primary Buttons (Sapphire Action)
- **Style:** `primary_container` background with `on_primary_container` text.
- **Radius:** `md` (0.375rem).
- **Interaction:** On hover, apply a `0px 0px 15px` glow using the `primary` color at 30% opacity.

### Status Badges (The Glow)
Instead of flat chips, badges use a "Core & Aura" style.
- **Success:** Text in `tertiary`, Background in `tertiary_container` (20% opacity).
- **Glow:** A subtle inner-shadow of `tertiary` to make the badge appear self-illuminated.

### Data Tables (The Machine View)
- **Rules:** No vertical or horizontal lines. 
- **Separation:** Use `0.4rem` (Spacing 2) of vertical padding.
- **Zebra Striping:** Use `surface_container_low` for even rows; `surface` for odd.
- **Hover:** Active rows transition to `surface_bright`.

### Side Drawers (JSON Inspector)
- **Visuals:** Use the Glassmorphism rule (Backdrop blur).
- **Layout:** Use `JetBrains Mono` for all content. 
- **Header:** Use `headline-sm` with a `primary` color accent line (2px height) at the very top to indicate "Active Inspection."

### Input Fields
- **Background:** `surface_container_lowest`.
- **Border:** Ghost Border (15% `outline_variant`).
- **Focus:** Transition the border to 100% `primary` opacity with a subtle `primary` outer glow.

---

## 6. Do's and Don'ts

### Do:
- **Use "Space as Structure":** Use the spacing scale (e.g., `Spacing 8` for section margins) to create invisible boundaries.
- **Embrace Mono:** Use Monospace for any string that is "machine-generated" (IP addresses, IDs, timestamps).
- **Layer Surfaces:** Always place lighter containers on darker backgrounds to indicate "lift."

### Don't:
- **Don't use 100% white (#FFFFFF):** Use `on_surface` (#e5e2e1) to reduce eye strain in high-density environments.
- **No Heavy Borders:** If you feel the need to draw a line, try a background color shift first.
- **No Standard Shadows:** Avoid the "Material Design" look. Stay flat or use wide, ambient, low-opacity blurs.
- **No Dividers in Lists:** Use `Spacing 1.5` and background shifts instead of horizontal rules.