# UI design

## Direction

The interface is Persian first: `<html lang="fa" dir="rtl">`, Vazirmatn, and a
composition built from the right edge. It is not a translated English layout.

References studied before building (principles, not copies):

- **awwwards / recent.design** — strong single focal point, generous negative
  space, one accent gradient, restrained motion.
- **spline.design** — a soft 3D object as the identity; glass and light instead
  of flat illustrations.
- **ui.aceternity / 21st.dev** — layered glass surfaces, thin light borders,
  inner highlight lines.
- **reactbits** — micro-interactions: button shine, hover lift, floating chips.
  Rebuilt with CSS and Vanilla JS, no React.
- **dribbble / mobbin** — authentication flow: minimal fields, clear error
  states, one primary action.

The result is an original identity named **آرکا (Arka)**: midnight indigo,
aurora light, frosted glass, and a glass torus as the 3D hero.

## Visual system

| Token | Value | Use |
|---|---|---|
| `--ink-950` | `#04060e` | page background |
| `--iris` | `#7c6cff` | primary accent |
| `--aqua` | `#38e0c8` | success, secondary accent |
| `--gold` | `#ffc978` | admin role, highlight |
| `--danger` | `#ff6b81` | errors |
| Surface | `rgba(255,255,255,.055)` | glass cards |
| Radius | 28 / 20 / 14 px | cards, panels, controls |
| Type | Vazirmatn 400–800 | all text |
| Motion | `cubic-bezier(.22,1,.36,1)` | all transitions |

Depth comes from three layers, not from heavy shadows:

1. a fixed aurora background with a slow conic drift and a grid that fades out,
2. a faint grain overlay so gradients never look flat,
3. glass panels: `backdrop-filter: blur(26px)`, 1px light border, inset
   highlight, deep soft shadow.

## Screens

### Login

Split layout: the form sits on the right (first in reading order), the 3D hero
on the left. The hero shows the generated glass torus, a floating glass card
with a tilted perspective and a slow float, three metric chips and a slogan in
a gradient clip text.

The form uses icon-prefixed glass controls, a focus ring in iris, an inline
error row that appears with a slide, a shake on failure, a password reveal
button, a custom checkbox, and a primary button with a light sweep. Submitting
shows a spinner inside the button; success shows a glass overlay with a check
before the redirect.

### Register

Same shell. Two column grids for name fields and password fields, a four
segment strength meter (weak → strong) with Persian labels, live confirm
password check, then the same success overlay. On success the account is
logged in automatically.

### Dashboard

- Sidebar on the right: brand, nav (نمای کلی / کاربران / پروفایل من), signed-in
  user card, logout.
- Top bar: page title, Persian date (`Intl.DateTimeFormat('fa-IR')`), role chip.
- Overview: four stat cards, each with its own glow colour, and a recent users
  table. Regular users see a permission note instead of admin statistics.
- Users: search box with 320 ms debounce, role and status badges, edit and
  delete actions, pagination with Persian numerals.
- Profile: identity card plus an edit form; the password field is optional.
- Create/edit user and delete confirmation use native `<dialog>` with a blurred
  backdrop, so focus trapping and Escape come from the browser.

## Numbers, dates and names

- `Intl.NumberFormat('fa-IR')` for every count, page number and total.
- `Intl.DateTimeFormat('fa-IR')` for join dates and update times (Persian
  calendar).
- User names and emails are set `direction: ltr` inside RTL text, so they read
  correctly without breaking the layout.
- Persian errors are written for people, e.g. «نام کاربری یا گذرواژه نادرست
  است.» — the same message for unknown user and wrong password.

## Responsiveness

- ≤ 1080 px: the auth screens stack, the hero shrinks to a banner; the sidebar
  becomes a horizontal sticky bar.
- ≤ 720 px: single column forms, full width search, icon-only logout, centered
  pager.
- Tables scroll inside their own container so the page never scrolls sideways.

## Accessibility and performance

- Visible `:focus-visible` rings, real labels, `aria-pressed` on the password
  toggles, `aria-live` on the strength meter and toast stack, `role="status"`.
- Contrast kept high on glass surfaces; body text is `#edf0fb` on `#04060e`.
- `prefers-reduced-motion: reduce` removes animation and transition duration.
- Only two images ship: the 18 KB WebP hero and self-hosted WOFF2 fonts (five
  weights, ~51 KB each). No font CDN, no JavaScript framework.
