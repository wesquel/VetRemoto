Settings toggle that applies immediately (no Save button in the same row).

```jsx
<Switch checked={sms} onChange={() => setSms(!sms)}
  label="Appointment reminders by SMS"
  description="Sent 24 hours and 1 hour before your visit." />
```

Label left, control right, description under the label. Use Switch only when the change takes effect at once; if the change needs confirming, use Checkbox inside a form with a Save action.
