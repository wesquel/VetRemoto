Radio group for a single choice where each option needs a word of explanation (appointment type, consultation channel).

```jsx
<Radio name="channel" label="How would you like to be seen?" value={channel} onChange={setChannel}
  options={[
    {value:"video",label:"Video consultation",description:"12 to 20 minutes, from home."},
    {value:"phone",label:"Phone call",description:"Best for follow-ups and results."},
    {value:"clinic",label:"In person",description:"Kalvebod Clinic, next available Thursday."}
  ]} />
```

Use `layout="row"` only for two short options with no descriptions. Always render a legend: an unlabelled radio group fails accessibility review.
