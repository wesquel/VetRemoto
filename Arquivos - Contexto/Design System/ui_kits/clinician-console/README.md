# Clinician console, UI kit

Desktop surface for professionals, 1440x900. Dense but not cramped: 15px body, 14px table rows, mono tabular for every clinical number.

## Screens
| File | Screen | Notes |
| --- | --- | --- |
| `ScheduleScreen.jsx` | Day schedule | Segmented day/week/month, appointment rows with channel icon and status badge, current appointment tinted, right rail for results needing review and day counts. |
| `PatientScreen.jsx` | Patient record | Tabs for summary, results, medications, notes. Results table, home-reading sparkline, allergy alert panel, care team, editable note with sign-off. |
| `ConsultationScreen.jsx` | Live consultation | Video left with scrim and `onMedia` controls, right rail switching between note, record extract and chat. Destructive confirm on end. |
| `ResultsScreen.jsx` | Results queue | Needs-review filter, per-row sign-off, flagged values in red mono. |
| `ConsoleShell.jsx` | Frame | Teal-900 sidebar with counts, page top bar with tab slot, panel scroll container. |

## Interaction in `index.html`
Sidebar switches sections. A schedule row opens the patient record; "Start next consultation" or the patient header opens the live call; ending the call returns to the record. Results rows open the same record screen. Patients, Messages and Letters are deliberately blank: no source design existed for them.

## Rules this kit follows
- Sidebar is the only inverse surface; content stays on n-25 with white cards.
- Tables use one hairline per row and a sunken header, never a border on every side.
- Allergy and abnormal-result warnings are persistent inline banners, never toasts.
- One primary button per screen; the sign-off action in a table row is `secondary` plus a ghost icon button.
