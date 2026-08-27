Switches between sections of the same screen. Two variants, never both on one screen.

```jsx
<Tabs value={tab} onChange={setTab} items={[
  {value:"summary",label:"Summary"},
  {value:"results",label:"Results",count:3},
  {value:"meds",label:"Medications"},
  {value:"letters",label:"Letters"}
]} />

<Tabs variant="segmented" size="s" value={range} onChange={setRange}
  items={[{value:"day",label:"Day"},{value:"week",label:"Week"},{value:"month",label:"Month"}]} />
```

Underline tabs sit directly above the content they filter, aligned with the page gutter. `count` is for genuinely unread or actionable items only. Four to six tabs maximum; beyond that use the sidebar.
