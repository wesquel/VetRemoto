Single-choice picker for known, short option sets (speciality, clinic, appointment type).

```jsx
<Select label="Speciality" value={spec} onChange={e => setSpec(e.target.value)}
  options={[{value:"gp",label:"General practice"},{value:"cardio",label:"Cardiology"},{value:"derm",label:"Dermatology"}]} />
```

Uses the native select on purpose: it is keyboard and screen-reader correct and works on mobile. For 2-3 mutually exclusive options prefer Radio; for filters that combine, use Tag chips.
