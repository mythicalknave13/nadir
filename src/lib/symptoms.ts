import type { SymptomEntry } from './rules';

export const SYMPTOMS: { key: keyof SymptomEntry; label: string }[] = [
  { key: 'unwell', label: 'Feel generally unwell' },
  { key: 'chills', label: 'Shivering / chills' },
  { key: 'bleeding', label: 'Bleeding / black stools' },
  { key: 'breathless', label: 'Breathless / chest pain' },
  { key: 'confused', label: 'Confused / very drowsy' },
  { key: 'vomitingNoFluids', label: "Can't keep fluids down" },
  { key: 'diarrhoea4plus', label: 'Diarrhoea 4+ times more than usual' },
  { key: 'mouthSoresCantEat', label: 'Mouth sores, hard to eat' },
  { key: 'jaundice', label: 'Yellow eyes or skin' },
  { key: 'darkUrine', label: 'Dark urine' },
  { key: 'rightRibPain', label: 'Pain under right ribs' },
  { key: 'lessUrine', label: 'Passing much less urine' },
  { key: 'noUrineDay', label: 'No urine for a day' },
  { key: 'swelling', label: 'New swelling' },
  { key: 'feverMedsTaken', label: 'Took paracetamol/steroids in last 6h' },
];

export const SYMPTOM_LABEL = Object.fromEntries(SYMPTOMS.map(s => [s.key, s.label])) as Record<keyof SymptomEntry, string>;
