export interface QuickPhrase {
  id: string;
  chipLabel: string;
  category: string;
  english: string;
  hindi: string;
  signCue: string;
}

/** Universal everyday communication phrases (not limited to transit) */
export const COMMUNICATION_QUICK_PHRASES: QuickPhrase[] = [
  {
    id: 'p-help',
    chipLabel: 'Need Help',
    category: 'General',
    english: 'Excuse me, could you please help me for a moment?',
    hindi: 'माफ़ कीजिए, क्या आप एक पल मेरी मदद कर सकते हैं?',
    signCue: 'Rest one closed hand on your open opposite palm and lift both upward together.',
  },
  {
    id: 'p-repeat',
    chipLabel: 'Slow Speech',
    category: 'Clarity',
    english: 'Please speak a little slower, or show me in writing.',
    hindi: 'कृपया थोड़ा धीरे बोलें, या लिखकर दिखाएँ।',
    signCue: 'Lower one open palm slowly downward, then mimic writing on your opposite palm.',
  },
  {
    id: 'p-thanks',
    chipLabel: 'Yes / Thanks',
    category: 'Reply',
    english: 'Yes, thank you very much. I understand.',
    hindi: 'हाँ, बहुत-बहुत धन्यवाद। मैं समझ गया।',
    signCue: 'Nod gently while bringing flat fingertips forward from your chin toward the listener.',
  },
  {
    id: 'p-wait',
    chipLabel: 'Wait Please',
    category: 'Reply',
    english: 'Please wait a moment. I need a little more time.',
    hindi: 'कृपया थोड़ा रुकिए। मुझे कुछ समय चाहिए।',
    signCue: 'Hold one open palm facing forward at chest height and gently pulse once.',
  },
  {
    id: 'p-water',
    chipLabel: 'Water / Seat',
    category: 'Comfort',
    english: 'Could I please have some water or a place to sit?',
    hindi: 'क्या मुझे थोड़ा पानी या बैठने की जगह मिल सकती है?',
    signCue: 'Cup your hand briefly near your mouth for water, or tap two fingers over two fingers for seat.',
  },
  {
    id: 'p-family',
    chipLabel: 'Call Family',
    category: 'Support',
    english: 'Could you please help me contact my family member?',
    hindi: 'क्या आप मेरे परिवार से संपर्क करने में मदद कर सकते हैं?',
    signCue: 'Hold thumb and little finger near your ear like a phone, pointing gently afterward.',
  },
  {
    id: 'p-way',
    chipLabel: 'Restroom / Exit',
    category: 'Wayfinding',
    english: 'Excuse me, where is the nearest restroom or exit?',
    hindi: 'माफ़ कीजिए, सबसे पास शौचालय या बाहर निकलने का रास्ता कहाँ है?',
    signCue: 'Point smoothly outward with an open hand and raise your eyebrows slightly as a question.',
  },
  {
    id: 'p-emergency',
    chipLabel: 'Urgent Help',
    category: 'Emergency',
    english: 'I need urgent help. Please call emergency number 112.',
    hindi: 'मुझे तुरंत मदद चाहिए। कृपया आपातकालीन नंबर 112 पर कॉल करें।',
    signCue: 'Wave both open hands crisply near shoulder height to signal urgent attention.',
  },
];

export type EducationDiagramKey = 'photosynthesis' | 'first-aid' | 'budgeting' | 'internet';

export interface EducationTopic {
  id: string;
  chipLabel: string;
  category: string;
  title: string;
  summary: string;
  diagramKey: EducationDiagramKey;
  audioScript: string;
  keyPoints: string[];
  videoSlides: Array<{
    title: string;
    caption: string;
  }>;
  youtubeQuery: string;
}

/** General everyday & academic starter topics (zero transit bias) */
export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'top-photo',
    chipLabel: 'Photosynthesis',
    category: 'Science',
    title: 'How Plants Make Food',
    summary: 'Plants turn sunlight, water, and carbon dioxide into sugar and oxygen.',
    diagramKey: 'photosynthesis',
    audioScript:
      'Photosynthesis is how green plants make their own food. Leaves absorb sunlight using a green pigment called chlorophyll. Roots pull up water from the soil, and tiny leaf pores take in carbon dioxide from the air. Together, they create glucose for energy and release fresh oxygen for us to breathe.',
    keyPoints: [
      'Inputs: Sunlight, water (from roots), and carbon dioxide (from air).',
      'Where it happens: Inside green leaf cells containing chlorophyll.',
      'Outputs: Glucose (plant energy) and oxygen (released to air).',
    ],
    videoSlides: [
      { title: '1. Gather Sunlight & Air', caption: 'Leaves absorb sunlight and take in carbon dioxide.' },
      { title: '2. Pull Up Water', caption: 'Roots carry water upward through the stem to leaves.' },
      { title: '3. Produce Food & Oxygen', caption: 'Sugar feeds the plant while oxygen flows back into the air.' },
    ],
    youtubeQuery: 'photosynthesis simple explanation animated',
  },
  {
    id: 'top-firstaid',
    chipLabel: 'First Aid',
    category: 'Health & Safety',
    title: 'Basic First Aid Steps',
    summary: 'Calm, practical actions while waiting for professional medical help.',
    diagramKey: 'first-aid',
    audioScript:
      'Basic first aid starts with staying calm and checking safety first. For small cuts, wash gently with clean water and cover with a sterile bandage. For minor burns, hold the area under cool running water for ten to fifteen minutes—never apply ice or toothpaste. If someone collapses or has trouble breathing, call 112 immediately.',
    keyPoints: [
      'Minor cuts: Rinse with clean water, press gently, cover cleanly.',
      'Minor burns: Cool under running water for 10–15 minutes (no ice).',
      'Serious injury: Stay calm and call 112 or 108 right away.',
    ],
    videoSlides: [
      { title: '1. Check Safety First', caption: 'Make sure the area is safe for you and the person.' },
      { title: '2. Cool or Clean', caption: 'Use clean running water for minor burns or scrapes.' },
      { title: '3. Call for Help', caption: 'Dial 112 or 108 for severe bleeding, fainting, or chest pain.' },
    ],
    youtubeQuery: 'basic first aid steps everyone should know',
  },
  {
    id: 'top-budget',
    chipLabel: 'Budgeting',
    category: 'Life Skills',
    title: 'The 50 / 30 / 20 Money Rule',
    summary: 'A simple way to split monthly income across needs, wants, and savings.',
    diagramKey: 'budgeting',
    audioScript:
      'The fifty thirty twenty rule makes monthly budgeting simple. Use fifty percent of your income for essentials like rent, groceries, bills, and medicine. Set aside thirty percent for personal choices like dining out or hobbies. Save the remaining twenty percent for emergencies or future goals.',
    keyPoints: [
      '50% Needs: Housing, food, utilities, transport, healthcare.',
      '30% Wants: Entertainment, outings, non-essential shopping.',
      '20% Savings: Emergency fund, education, long-term goals.',
    ],
    videoSlides: [
      { title: '1. Essentials (50%)', caption: 'Cover bills, groceries, and core monthly expenses first.' },
      { title: '2. Flexible Wants (30%)', caption: 'Keep comfortable room for personal enjoyment.' },
      { title: '3. Safety Net (20%)', caption: 'Build savings gradually before spending the rest.' },
    ],
    youtubeQuery: '50 30 20 budget rule explained simply',
  },
  {
    id: 'top-internet',
    chipLabel: 'Internet',
    category: 'Technology',
    title: 'How the Internet Sends Data',
    summary: 'Messages break into tiny packets that travel quickly and reassemble on your screen.',
    diagramKey: 'internet',
    audioScript:
      'When you open a website, your phone sends a request through Wi-Fi or mobile towers to your internet provider. The website server splits its page into tiny pieces called packets. Each packet takes the fastest available route through fiber cables and arrives back on your screen to rebuild the page in milliseconds.',
    keyPoints: [
      'Your device sends a request to a server storing the webpage.',
      'Large files split into small packets for fast, reliable travel.',
      'Packets reassemble in exact order when they reach your device.',
    ],
    videoSlides: [
      { title: '1. Send Request', caption: 'Your browser asks a server for a page or video.' },
      { title: '2. Split Into Packets', caption: 'Data breaks into tiny labeled bundles to travel fast.' },
      { title: '3. Rebuild on Screen', caption: 'Your device puts every packet back together seamlessly.' },
    ],
    youtubeQuery: 'how the internet works simple animation',
  },
];

export interface EmergencyContact {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  urgent?: boolean;
}

/** Primary Indian national emergency helplines */
export const PRIMARY_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'em-112',
    number: '112',
    title: 'National Emergency',
    subtitle: 'Police · Fire · Medical',
    urgent: true,
  },
  {
    id: 'em-108',
    number: '108',
    title: 'Ambulance',
    subtitle: 'Medical emergency',
    urgent: true,
  },
  {
    id: 'em-100',
    number: '100',
    title: 'Police',
    subtitle: 'Immediate safety',
  },
  {
    id: 'em-101',
    number: '101',
    title: 'Fire & Rescue',
    subtitle: 'Fire hazards',
  },
  {
    id: 'em-181',
    number: '181',
    title: 'Women Helpline',
    subtitle: '24×7 support',
  },
  {
    id: 'em-1098',
    number: '1098',
    title: 'Childline',
    subtitle: 'Child safety',
  },
];

export const MORE_EMERGENCY_CONTACTS: EmergencyContact[] = [
  { id: 'em-1073', number: '1073', title: 'Road Accident', subtitle: 'Highway emergency' },
  { id: 'em-139', number: '139', title: 'Rail Assistance', subtitle: 'Train & Divyangjan help' },
  { id: 'em-14416', number: '14416', title: 'Tele-MANAS', subtitle: 'Mental health support' },
  { id: 'em-1930', number: '1930', title: 'Cyber Crime', subtitle: 'Online fraud help' },
  { id: 'em-1091', number: '1091', title: 'Safety Helpline', subtitle: 'Urgent distress' },
];
