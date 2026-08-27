Checkbox with optional description line; the description carries consent and privacy detail.

```jsx
<Checkbox checked={consent} onChange={() => setConsent(!consent)}
  label="Share this record with Dr Vermeer"
  description="Access lasts 30 days. You can revoke it at any time in Privacy." />
```

Stack checkboxes in a column with `gap: var(--space-5)`. Consent copy states what happens, for how long, and how to undo it. Never pre-check a consent box.
