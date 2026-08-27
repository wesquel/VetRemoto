Icon-only control for toolbars, card overflow menus and video-call controls.

```jsx
<IconButton icon="dots-three-vertical" label="More actions" />
<IconButton icon="microphone-slash" label="Mute" size="l" shape="round" tone="onMedia" />
<IconButton icon="trash" label="Delete document" tone="danger" size="s" />
```

`onMedia` is the only tone allowed over video or photography (translucent white fill keeps AA contrast). Use `size="l"` on touch surfaces: 48px clears the 44px minimum. A label is mandatory, never decorative-only.
