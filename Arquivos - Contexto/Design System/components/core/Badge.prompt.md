Status pill: the only component allowed to use the clinical status colors.

```jsx
<Badge tone="confirmed" icon="check-circle">Confirmed</Badge>
<Badge tone="live" dot>In consultation</Badge>
<Badge tone="urgent" size="s">Review needed</Badge>
```

One badge per row or card header. Labels are one or two words, sentence case. The `dot` prop is reserved for genuinely live state (consultation running, clinician online), never as decoration. Do not use Badge for user-editable labels; that is Tag.
