Descriptive or removable label. Unlike Badge it never carries clinical status color.

```jsx
<Tag icon="pill">Metformin 500mg</Tag>
<Tag tone="brand" onRemove={() => clearFilter("video")}>Video visits</Tag>
```

Use for allergies, conditions, medication lists, specialities and active filters. Group them in a flex row with `gap: var(--gap-tight)`. Sentence case, real clinical strings, never abbreviations the patient will not recognise.
