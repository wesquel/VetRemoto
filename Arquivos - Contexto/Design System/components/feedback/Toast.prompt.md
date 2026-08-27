Feedback message. Floating (default) for transient confirmations, `inline` for banners that stay on the page.

```jsx
<Toast tone="success" title="Appointment booked" message="Tuesday 14 May, 09:20 with Dr Vermeer. Added to your calendar." onDismiss={dismiss} />
<Toast inline tone="warning" title="Two results need review" message="Both were flagged by the lab on 2 May." action={<Button variant="ghost" size="s">Open results</Button>} />
```

Clinical warnings and errors are never transient: use `inline` so they persist. Floating toasts auto-dismiss after roughly 6 seconds and stack bottom-right on desktop, bottom-centre on mobile.
