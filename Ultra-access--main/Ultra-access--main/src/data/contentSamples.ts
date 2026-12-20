import type { SampleDocument } from '../types/platform';

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'aiims-opd-circular',
    title: 'Hospital OPD Registration & Accessible Entry Guide',
    sourceInstitution: 'AIIMS-DELHI (Sample)',
    category: 'Healthcare',
    recommendedMode: 'plain-summary',
    description: 'Dense patient instructions converted into concise, step-by-step accessible guidance.',
    content: `Notice for Outpatient Department (OPD) Visitors — Ansari Nagar Campus.
All new and follow-up patients visiting the Rajkumari Amrit Kaur (RAK) OPD Block must complete registration between 08:00 AM and 11:30 AM, Monday through Saturday. Patients with mobility impairments, senior citizens aged 65 and above, and pregnant visitors are entitled to priority token counters located at Ground Floor Entry A near the wheelchair bay.
Please carry a valid government photo identity card, previous prescription records, and diagnostic reports if applicable. Free wheelchair assistance is available at Gate A against a returnable token without deposit.
Visitors arriving via Yellow Line Metro should use Lift Exit at Gate 2 and take the scheduled M-12 accessible feeder shuttle to Masjid Moth OPD Porch. Emergency cases must proceed directly to Ring Road Gate 3, which remains open 24 hours a day. For additional assistance or large-print directional leaflets, visit Central Enquiry Counter 4.`,
  },
  {
    id: 'bus-42-advisory',
    title: 'Route 42 Temporary Shelter Relocation Notice',
    sourceInstitution: 'BUS-42 (Sample)',
    category: 'Public Transit',
    recommendedMode: 'action-items',
    description: 'Sample corridor service notice showing detour steps and kerb-ramp alternatives.',
    content: `Public Advisory: Route 42 (Mori Gate Terminal to Mehrauli Terminal).
Effective during weekday civic maintenance hours, the southbound bus stop adjacent to ITO Vikas Bhawan will shift 60 metres south toward the pedestrian crossing near Metro Gate 3. Commuters requiring step-free kerb ramp access should board from the temporary painted bay marked with yellow tactile cones.
Low-floor buses operating on Route 42 display destination headsigns in English and Hindi. Please alert the conductor before reaching your destination stop if you require ramp deployment. Scheduled departure intervals remain approximately 15 minutes during morning peak hours. Note that these timings are static schedule estimates and passengers should allow extra transfer time during peak traffic.`,
  },
  {
    id: 'school-exam-circular',
    title: 'Accessible Term Examination & Scribe Policy Circular',
    sourceInstitution: 'SCHOOL-01 (Sample)',
    category: 'Education',
    recommendedMode: 'structured-outline',
    description: 'School policy notice formatted for screen-reader navigation and student checklists.',
    content: `Academic Circular: Term II Examination Accommodations.
Students requiring accessible examination arrangements must submit their preference form at the Resource Room (Ground Floor, East Wing) at least 10 working days before the first examination date. Available provisions include 20 minutes of compensatory extra time per hour of examination, provision of a qualified scribe or reader, large-print question papers set in 18-point font, and access to ground-floor examination rooms with step-free doorways.
Students using personal assistive technology or Braille slates must register the equipment details with the Examination Coordinator. Parents or guardians may schedule a consultation every Tuesday or Thursday between 10:00 AM and 01:00 PM. Confirmation slips will be issued in both printed large-text and digital screen-reader-friendly text formats.`,
  },
];

export const BILINGUAL_SAMPLE_GLOSSARY: Array<{ en: string; hi: string; explanation: string }> = [
  { en: 'accessible', hi: 'सुगम (Sugam)', explanation: 'Usable independently by persons with diverse access needs.' },
  { en: 'registration', hi: 'पंजीकरण (Panjikaran)', explanation: 'Official check-in desk process before a service.' },
  { en: 'wheelchair', hi: 'व्हीलचेयर (Wheelchair)', explanation: 'Mobility aid requiring step-free ramps and wide doorways.' },
  { en: 'priority', hi: 'प्राथमिकता (Prathmikta)', explanation: 'Faster queue or reserved seating offered first.' },
  { en: 'emergency', hi: 'आपातकालीन (Aapatkalin)', explanation: 'Urgent 24-hour service requiring immediate attention.' },
  { en: 'shuttle', hi: 'शटल बस (Shuttle)', explanation: 'Short-distance connector bus between a station and campus.' },
  { en: 'examination', hi: 'परीक्षा (Pariksha)', explanation: 'Formal academic test or assessment.' },
  { en: 'scribe', hi: 'लेखक सहायक (Scribe)', explanation: 'Trained helper who writes dictated answers in an exam.' },
  { en: 'circular', hi: 'परिपत्र (Paripatra)', explanation: 'Official notice shared with visitors, parents, or passengers.' },
  { en: 'ramp', hi: 'रैंप / ढलान पथ (Ramp)', explanation: 'Sloped walkway replacing steps for easier access.' },
  { en: 'commuters', hi: 'यात्री (Yatri)', explanation: 'People traveling daily by bus, metro, or train.' },
  { en: 'shelter', hi: 'बस शेल्टर / प्रतीक्षालय', explanation: 'Covered waiting area with seating at a bus stop.' },
  { en: 'consultation', hi: 'परामर्श (Paramarsh)', explanation: 'Scheduled meeting to discuss individual support needs.' },
  { en: 'diagnostic', hi: 'जाँच संबंधी (Jaanch)', explanation: 'Medical test reports such as blood work or scans.' },
  { en: 'tactile', hi: 'स्पर्श योग्य (Sparsh Yogya)', explanation: 'Raised textured surface felt underfoot or by hand.' },
];
