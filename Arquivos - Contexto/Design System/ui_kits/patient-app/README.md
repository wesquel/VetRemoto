# Patient app, UI kit

Mobile surface for patients: what is happening next, how to get seen, and what is in their record. Rendered in a 402x844 frame at 1x.

## Screens
| File | Screen | Notes |
| --- | --- | --- |
| `HomeScreen.jsx` | Home | One brand-tinted card for the next appointment, three quick actions, one inline warning for flagged results, recent activity list. |
| `BookingScreen.jsx` | Book a visit | Channel radio group, speciality select, day strip with remaining-slot counts, time grid at 44px targets, reason textarea, sticky summary footer. |
| `ConsultScreen.jsx` | Video consultation | Waiting room then live call. Scrim over video, `onMedia` round controls, self-view, destructive confirm dialog on end. |
| `RecordsScreen.jsx` | Record | Tabs for summary, results, medications, sharing. Mono tabular values with reference ranges and status badges. |
| `AccountScreen.jsx` | Account | Detail rows, notification switches, security banner. |
| `Shell.jsx` | Frame | Status bar, header, bottom tab bar, scroll area, avatar helper. |

## Interaction in `index.html`
Bottom tabs switch screens. Home "Join consultation" opens the waiting room, then Join now starts the timer; ending the call returns home. Booking confirms into a success toast on Home. Record tabs and sharing switches are live.

## Rules this kit follows
- Exactly one primary button per screen.
- Status only ever appears as a Badge, never as a coloured row.
- Every number that can be compared down a column is JetBrains Mono, tabular.
- Touch controls are 44px or larger; primary actions use size `l`.
- Photography is placeholder (picsum.photos) and desaturated slightly; text over photography always sits on a scrim.
