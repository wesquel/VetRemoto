Default container for grouped content: appointment cards, record sections, dashboard panels.

```jsx
<Card title="Upcoming appointment" subtitle="Dr Ilse Vermeer, Cardiology" action={<Badge tone="confirmed">Confirmed</Badge>} footer={<Button size="s" iconLeft="video-camera">Join</Button>}>
  <p>Tuesday 14 May, 09:20. Video consultation.</p>
</Card>
```

Only one `tone="brand"` card per screen (the next action). `padding="none"` when the card wraps a table, list or image so rows can own their own padding. Cards default to a hairline border and shadow-1; deeper shadow means the surface is floating (popover, dialog), not just grouped.
