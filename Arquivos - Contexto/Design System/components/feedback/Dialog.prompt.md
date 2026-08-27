Modal confirmation or short form. Reserve it for irreversible or clinically significant actions.

```jsx
<Dialog open={open} tone="danger" width={420} onClose={close}
  title="Cancel Tuesday's appointment?"
  description="Dr Vermeer will be notified. The 09:20 slot may be taken by another patient."
  footer={<><Button variant="secondary" onClick={close}>Keep appointment</Button><Button variant="danger" onClick={confirm}>Cancel appointment</Button></>} />
```

Title asks the question in the patient's words; description states the consequence. Footer order is secondary then primary. Escape and backdrop close it. Never stack two dialogs.
