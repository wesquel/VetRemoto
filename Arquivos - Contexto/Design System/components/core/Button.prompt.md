The standard action control: use it for anything a patient or clinician commits to, and keep exactly one `primary` per view.

```jsx
<Button iconLeft="video-camera">Join consultation</Button>
<Button variant="secondary" size="s">Reschedule</Button>
<Button variant="ghost" iconLeft="paperclip">Attach result</Button>
<Button variant="danger" size="s">Cancel appointment</Button>
<Button loading fullWidth size="l">Booking</Button>
```

Variants: `primary` (teal-700, white label), `secondary` (white with hairline border and shadow-1), `ghost` (teal text, teal-50 hover), `danger` (red-500). Sizes map to 32 / 40 / 48px; use `l` on mobile so hit targets clear 44px. Labels are 1-3 words, sentence case, verb first ("Join consultation", not "Consultation join"). No dashes, no emoji.
