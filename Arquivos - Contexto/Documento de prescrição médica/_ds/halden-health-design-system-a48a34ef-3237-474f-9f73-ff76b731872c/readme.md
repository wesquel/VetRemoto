# Halden Health Design System

Secure remote healthcare platform for patients and professionals: online appointments, video consultations, scheduling and medical records.

> **Placeholder brand.** The brief supplied a one-line company description and one skill document, no company name, logo, fonts, screenshots, Figma file or codebase. "Halden Health" is a placeholder name so the system has something coherent to wear, and no logo has been drawn. Rename and re-skin once real brand material exists.

## Sources given
| Source | Status |
| --- | --- |
| `uploads/taste-SKILL.md` | Read in full. An anti-slop frontend skill (brief inference, dial system, banned AI tells, pre-flight checklist). It shaped the aesthetic decisions below: single accent, one radius system, no em-dashes, no decorative dots, no fake screenshots, real photography, restrained motion. |
| Company description | "Secure remote healthcare platform for patients and professionals, with online appointments, video consultations, scheduling and medical records." |
| Figma / codebase / decks / logos / fonts | None provided. Everything visual here is authored from scratch and flagged where a substitution was made. |

## Design read
Trust-first regulated healthcare for two audiences at once: patients on mobile who are anxious and in a hurry, and clinicians on desktop who are fast and time-poor. Low design variance, low motion, medium density. Deep teal instead of the default medical blue, one amber accent, cool neutrals, generous type sizes, no ornament.

## Products
| Product | Surface | Kit |
| --- | --- | --- |
| Patient app | Mobile web, 402x844 | `ui_kits/patient-app/` |
| Clinician console | Desktop, 1440x900 | `ui_kits/clinician-console/` |
| Marketing site | Public web, 1440 | `ui_kits/marketing-site/` |

---

## CONTENT FUNDAMENTALS

**Voice.** Plain, calm, specific. The product is talking to someone who may be worried, so it says what is happening, when, and what they can do. No cheerleading, no metaphor, no cleverness.

**Person.** Address the patient as "you". The clinic speaks as "we" only in support and legal contexts. Never "I". In the console, the clinician is "you" and the patient is named ("Marit is in the waiting room", not "the patient has arrived").

**Casing.** Sentence case everywhere: headings, buttons, labels, tabs, badges. Only proper nouns and drug names carry capitals. No title case, no all-caps except the 11.5px eyebrow label.

**Buttons and labels.** Verb first, one to three words: "Book a visit", "Join consultation", "Sign and file", "Reschedule". Never "Submit", "Click here", "Learn more", or "Get started".

**Numbers and clinical values.** Always with units and, where relevant, the reference range: "38 nmol/L, reference 50 to 125". Times are 24-hour ("09:20"). Dates are day-month ("Tuesday 14 May"). Durations spelled out ("20 minutes").

**Status wording.** Confirmed, Awaiting confirmation, In consultation, Review needed, Completed, Low, Borderline, Normal. One or two words, never a sentence.

**Consent and privacy copy** states three things: what happens, for how long, how to undo it. Example: "Access lasts 30 days. You can revoke it at any time in Privacy."

**Bad news is never softened into vagueness.** "Vitamin D is low, which is common at this latitude in spring. Start a 20 microgram daily supplement and we will retest in three months." Say the finding, then the action.

**Empty and error states** name the cause and the next step: "We could not find that number. Check the letter from your clinic or use your date of birth instead."

**Punctuation.** No em-dashes or en-dashes anywhere in the interface; use a comma, a full stop, or a plain hyphen. Middle dots are limited to one per metadata line. No exclamation marks. Real typographic quotes in pull quotes.

**Emoji: never.** Not in interface copy, not in marketing, not in notifications. Every glyph comes from the icon set.

**Vibe.** Nordic clinical calm. The nearest reference points in tone are a good hospital appointment letter and a well-run pharmacy counter: precise, unhurried, human.

---

## VISUAL FOUNDATIONS

**Color.** Halden teal is the whole identity. `teal-700 #0c4a45` is the brand core and the primary button; `teal-500 #16736a` is interactive text; `teal-50` and `teal-100` are the only fills allowed behind teal text; `teal-900` is the inverse surface (sidebar, footer, security band). Amber is the single accent and appears only as attention or pending state, never as decoration. Neutrals are cool and faintly green-tinted so they sit under the teal; there is no pure black and no pure white text on color. Page background is `n-25`, cards are white. Clinical status has its own five-token set and is the only place semantic red, green and amber appear.

**Type.** Figtree for everything, JetBrains Mono for data. Display 44/34px at -0.022em to -0.018em tracking; titles 26/20/17px at 600; body 16.5/15/13.5px; labels 13px at 600; one 11.5px uppercase eyebrow with 0.08em tracking, rationed to roughly one per three sections. Every number that can be compared down a column is mono and tabular; prose numbers stay in Figtree. Prose measure is 64ch.

**Spacing and layout.** 2 to 96px scale. Cards pad 20px (24 loose), sections 72px, page gutters 24px in app and 32px on the site. Gaps: 8 tight, 16 default, 24 loose. Containers: 1280 app, 1240 site, 720 prose. Controls are 32/40/48px; touch surfaces use 48 so hit targets clear 44px. Layout is grid and flex with `gap`, never margin chains. The console is a fixed 248px inverse sidebar plus a scrolling panel and an optional 320 to 400px right rail; the app is a single scrolling column with a fixed bottom tab bar.

**Backgrounds.** Flat surfaces. One soft vertical gradient is permitted at the top of the marketing hero (`teal-50` into page) and one radial tint behind the app frame. No mesh gradients, no patterns, no textures, no noise, no hand-drawn illustration.

**Imagery.** Real photography of people and clinical spaces, cool and naturally lit, saturation pulled back to about 0.92 to keep it calm. No stock-smile stereotypes, no blue-tinted "tech medicine". Text over an image always sits on a scrim (`--scrim-top` / `--scrim-bottom`), never on bare photo. A teal duotone (luminosity blend over `teal-50`) is available for supporting marketing tiles. All current images are placeholders from `picsum.photos` with descriptive seeds and need replacing with licensed photography.

**Corners.** One system: 8px buttons and inputs, 12px cards, 18px dialogs and large media, pill for badges, avatars and round call controls, 3 to 5px for hairline chips and checkboxes. Nothing else.

**Borders and shadows.** A hairline border groups content; a shadow means the surface is floating. Shadows are teal-ink tinted and shallow: `shadow-1` resting card, `shadow-2` hover, `shadow-3` popover and toast, `shadow-4` dialog and device frame. No pure-black shadows, no glows, no colored shadows.

**Transparency and blur.** Only three places: the app's bottom tab bar and the site's sticky nav (`--surface-glass` at 82% plus 14px blur), and `onMedia` controls over video (white at 14 to 26%). Dialog backdrops use `teal-900` at 52% with a 2px blur. Everywhere else is opaque.

**Motion.** Restrained on purpose. Durations 80/140/200/280ms; `--ease-standard` for state, `--ease-entrance` for things arriving. Only transform and opacity animate. Dialogs fade up 8px and scale from 0.99. Toasts fade in. Nothing loops, nothing parallaxes, nothing hijacks scroll. Everything collapses under `prefers-reduced-motion`, which the motion tokens do at the token level.

**Hover, press, focus, disabled.** Hover darkens by one ramp step, never lightens; ghost controls pick up a `teal-50` or `n-100` wash; interactive cards lift 1px and go to `shadow-2`. Press adds a 0.985 scale over 80ms, no color-only feedback. Focus is a 3px teal ring at 30% opacity, always visible, never removed. Disabled is `n-100` fill with `n-400` text and a `not-allowed` cursor.

**Density.** The console is dense but never cramped: 14px table cells, one hairline per row, sunken table headers. The app is roomier: 14.5 to 15px rows, 12 to 14px vertical padding.

**Cards.** White, 12px radius, 1px `n-100` border, `shadow-1`, optional header with 17px semibold title and 13.5px muted subtitle, optional sunken footer bar separated by a hairline. At most one brand-tinted card per screen, reserved for the next thing the user should do.

---

## ICONOGRAPHY

**Substitution flagged.** No icon set was provided. The system uses the **Phosphor Icons web font**, loaded from CDN (`https://unpkg.com/@phosphor-icons/web@2.1.1/src/regular/style.css`, plus `/bold/` and `/fill/`). Every glyph routes through the `Icon` component so the family can be swapped in one place.

- **One family, one weight.** Phosphor `regular` at 18px default (16 in dense rows, 20 to 22 in nav and call controls). `fill` appears only for the active bottom-tab glyph and live-state markers; `bold` only inside the checkbox tick.
- **Color** is always `currentColor`, so icons inherit the text color of their row. Standalone icons in brand context use `--text-brand`; on media they are white.
- **No hand-rolled SVG.** If a glyph is missing, find the nearest Phosphor slug or add a second Phosphor weight. Never draw a path.
- **No emoji, no unicode symbols as icons**, no icon fonts other than Phosphor, no PNG icons.
- **Working vocabulary:** `calendar-blank` `calendar-dot` `calendar-plus` `clock` `video-camera` `video-camera-slash` `microphone` `microphone-slash` `phone` `phone-x` `chat-circle-text` `user` `users-three` `stethoscope` `heartbeat` `pill` `test-tube` `first-aid` `first-aid-kit` `file-text` `folder-simple` `download-simple` `paperclip` `bell` `lock-simple` `shield-check` `eye-slash` `clock-counter-clockwise` `magnifying-glass` `identification-card` `credit-card` `map-pin` `warning` `warning-circle` `info` `check` `check-circle` `caret-down` `caret-right` `dots-three-vertical` `gear` `sign-out` `monitor-arrow-up` `record` `scan` `house` `arrow-left` `arrow-right` `x` `plus`.
- **Logo:** none exists. Wherever a mark would go, the name is set in Figtree 600 with -0.018em tracking, "Halden" in `teal-700` (or white on inverse) and "Health" in `teal-500` (or `teal-300` on inverse). See `guidelines/wordmark.card.html`.

---

## Index

**Root**
- `styles.css` — the single entry point consumers link. Import lines only.
- `readme.md` — this file.
- `SKILL.md` — Agent Skills wrapper so this folder works inside Claude Code.
- `thumbnail.html` — homepage tile.

**`tokens/`** — `fonts.css` (Google Fonts substitution), `colors.css`, `typography.css`, `spacing.css`, `radius.css`, `elevation.css`, `motion.css`, `base.css` (element resets, link colors).

**`components/`** — 14 primitives, each with `.jsx`, `.d.ts`, `.prompt.md`, plus one card HTML per directory.
- `core/`: `Icon`, `Button`, `IconButton`, `Badge`, `Tag`, `Card`
- `forms/`: `Input` (with `multiline`), `Select`, `Checkbox`, `Radio`, `Switch`
- `feedback/`: `Dialog`, `Toast`, `Tooltip`
- `navigation/`: `Tabs`

*Intentional additions:* `Icon` (a wrapper so the whole system routes through one glyph family) and `Input`'s `multiline` mode instead of a separate TextArea component.

**`ui_kits/`** — `patient-app/`, `clinician-console/`, `marketing-site/`, each with its own README, `index.html` and screen JSX files. Patient app and marketing site are click-through; the console switches sections, opens records and runs a live consultation.

**`guidelines/`** — 20 specimen cards feeding the Design System tab: brand / neutral / accent / status / semantic / data-viz color, display / title / body / mono / in-use type, spacing scale / in use / control heights, radius, elevation, interaction states, wordmark, imagery, iconography.

## Known gaps
- Real brand name, logo and licensed fonts. Figtree and JetBrains Mono are Google Fonts stand-ins loaded from CDN, not self-hosted binaries.
- Phosphor is a substitute icon set.
- All photography is `picsum.photos` placeholder.
- No dark mode yet. Tokens are structured for it (semantic aliases only), but no dark scope is defined.
- Console sections for patients, messages and letters are deliberately blank: no source design existed to recreate.
- Marketing figures ("240 clinics", "94.6%") are mock sample data.
