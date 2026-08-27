The system's text field, used for everything from search to clinical notes (`multiline`).

```jsx
<Input label="Reason for visit" placeholder="Persistent cough for two weeks" hint="Shared with your clinician before the call." />
<Input label="NHS-style patient number" iconLeft="identification-card" error="We could not find that number." />
<Input label="Consultation notes" multiline rows={6} />
```

Label above, helper below, error below replacing the helper: that order never changes. Focus paints a teal border plus the 3px focus ring. Placeholder text is an example, not a label. For measurements use `suffix` ("mmol/L", "kg") rather than putting units in the label.
