Renders a single Phosphor icon at the brand's standard weight; use it for every glyph instead of inline SVG.

```jsx
<Icon name="calendar-blank" size={18} />
<Icon name="video-camera" size={20} weight="fill" color="var(--teal-500)" label="Video consultation" />
```

The host page must load the Phosphor web font: `<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/regular/style.css">` (plus `/bold/`, `/fill/` when those weights are used). Weight defaults to `regular`; only status dots and video controls use `fill`. Never hand-roll an SVG path when a Phosphor slug exists.
