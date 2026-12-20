export type GlobalVoiceCommand =
  | 'home'
  | 'back'
  | 'routecue'
  | 'content'
  | 'communication'
  | 'education'
  | 'emergency'
  | 'settings'
  | 'audio-first'
  | 'visual-first'
  | 'high-contrast'
  | 'font-up'
  | 'font-down'
  | 'read-screen'
  | 'repeat'
  | 'stop';

export interface VoiceOptionMatchCandidate {
  label: string;
  spokenLabel?: string;
}

export type ParsedVoiceCommand =
  | { kind: 'option'; index: number; matchedText: string }
  | { kind: 'global'; command: GlobalVoiceCommand; matchedText: string }
  | { kind: 'unknown'; raw: string };

const NUMBER_TOKEN_MAP = new Map<string, number>([
  // 1
  ['1', 1], ['one', 1], ['won', 1], ['want', 1], ['on', 1], ['first', 1], ['1st', 1],
  ['wan', 1], ['ek', 1], ['aak', 1], ['एक', 1], ['पहला', 1], ['वन', 1], ['फर्स्ट', 1],
  // 2
  ['2', 2], ['two', 2], ['too', 2], ['to', 2], ['tu', 2], ['tue', 2], ['second', 2], ['2nd', 2],
  ['do', 2], ['doo', 2], ['दो', 2], ['दूसरा', 2], ['टू', 2], ['सेकंड', 2],
  // 3
  ['3', 3], ['three', 3], ['tree', 3], ['free', 3], ['thee', 3], ['third', 3], ['3rd', 3],
  ['teen', 3], ['tin', 3], ['तीन', 3], ['तीसरा', 3], ['थ्री', 3],
  // 4
  ['4', 4], ['four', 4], ['for', 4], ['fore', 4], ['floor', 4], ['fourth', 4], ['4th', 4],
  ['char', 4], ['chaar', 4], ['चार', 4], ['चौथा', 4], ['फोर', 4],
  // 5
  ['5', 5], ['five', 5], ['fife', 5], ['hive', 5], ['fifth', 5], ['5th', 5],
  ['panch', 5], ['paanch', 5], ['पांच', 5], ['पाँच', 5], ['पांचवा', 5], ['फाइव', 5],
  // 6
  ['6', 6], ['six', 6], ['sick', 6], ['sex', 6], ['sicks', 6], ['sixth', 6], ['6th', 6],
  ['chhe', 6], ['che', 6], ['chah', 6], ['छह', 6], ['छठा', 6], ['सिक्स', 6],
  // 7
  ['7', 7], ['seven', 7], ['sven', 7], ['seventh', 7], ['7th', 7],
  ['saat', 7], ['sat', 7], ['सात', 7], ['सातवा', 7], ['सेवन', 7],
  // 8
  ['8', 8], ['eight', 8], ['ate', 8], ['hate', 8], ['eighth', 8], ['8th', 8],
  ['aath', 8], ['ath', 8], ['आठ', 8], ['आठवा', 8], ['एट', 8],
  // 9
  ['9', 9], ['nine', 9], ['mine', 9], ['line', 9], ['ninth', 9], ['9th', 9],
  ['nau', 9], ['no', 9], ['नौ', 9], ['नौवा', 9], ['नाइन', 9],
]);

const OPTION_PREFIX_WORDS = new Set([
  'option', 'options', 'opt', 'op', 'number', 'num', 'choice', 'choose',
  'select', 'pick', 'open', 'item', 'go', 'press', 'tap', 'click', 'please',
  'viklap', 'vikalp', 'विकल्प', 'नंबर', 'ऑप्शन', 'नम्बर', 'ओपन', 'खोलो',
]);

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'to', 'of', 'in', 'on', 'for', 'with', 'and', 'or', 'my',
  'me', 'please', 'open', 'go', 'show', 'start', 'mode', 'tab', 'page', 'screen',
  'option', 'number', 'select', 'choose', 'pick', 'want', 'would', 'like', 'can',
  'you', 'i', 'need', 'click', 'tap', 'press',
]);

const GLOBAL_PHRASES: Array<{ command: GlobalVoiceCommand; phrases: string[] }> = [
  { command: 'stop', phrases: ['stop', 'cancel', 'close', 'exit', 'quiet', 'dismiss', 'nevermind', 'never mind', 'band karo', 'रुको', 'बंद', 'बंद करो'] },
  { command: 'repeat', phrases: ['repeat', 'say again', 'again', 'once more', 'dobara', 'phir se', 'दोबारा', 'फिर से'] },
  { command: 'read-screen', phrases: ['read screen', 'read page', 'read options', 'read aloud', 'what are my options', 'padho', 'पढ़ो'] },
  { command: 'back', phrases: ['go back', 'back', 'previous', 'previous page', 'wapas', 'वापस'] },
  { command: 'home', phrases: ['home', 'home page', 'main menu', 'start page', 'ghar', 'होम'] },
  { command: 'emergency', phrases: ['emergency', 'sos', 'ambulance', 'police', 'fire', '112', '108', '100', '101', 'help me', 'call help', 'मदद', 'आपातकालीन', 'इमरजेंसी'] },
  { command: 'routecue', phrases: ['routecue', 'route cue', 'route queue', 'bus route', 'bus navigation', 'bus', 'transit', 'navigation', 'route', 'बस', 'रूटक्यू'] },
  { command: 'content', phrases: ['accessible content', 'content converter', 'content', 'document', 'converter', 'pdf', 'कंटेंट', 'डॉक्यूमेंट'] },
  { command: 'communication', phrases: ['communication', 'communicate', 'talk', 'sign language', 'speech to text', 'text to speech', 'कम्युनिकेशन'] },
  { command: 'education', phrases: ['education', 'learn', 'learning', 'study', 'lesson', 'lessons', 'शिक्षा', 'पढ़ाई', 'एजुकेशन'] },
  { command: 'settings', phrases: ['settings', 'setting', 'preferences', 'display and voice', 'voice settings', 'display settings', 'सेटिंग', 'सेटिंग्स'] },
  { command: 'audio-first', phrases: ['audio first', 'audio mode', 'audio', 'ऑडियो'] },
  { command: 'visual-first', phrases: ['visual first', 'visual mode', 'visual', 'विजुअल'] },
  { command: 'high-contrast', phrases: ['high contrast', 'contrast mode', 'combined mode', 'combined', 'contrast', 'कंट्रास्ट'] },
  { command: 'font-up', phrases: ['bigger text', 'larger text', 'increase text', 'font up', 'zoom in', 'make text bigger', 'बड़ा टेक्स्ट'] },
  { command: 'font-down', phrases: ['smaller text', 'decrease text', 'font down', 'zoom out', 'make text smaller', 'छोटा टेक्स्ट'] },
];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    // Remove punctuation while keeping all Unicode letters (incl. Hindi/Devanagari) and digits
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(normalized: string): string[] {
  return normalized ? normalized.split(' ').filter(Boolean) : [];
}

function parseExplicitOption(tokens: string[], optionCount: number): number | null {
  if (optionCount <= 0 || tokens.length === 0) return null;

  // Check patterns like "option 2", "option won", "open number two", "select 3rd", "opt1"
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];

    // Glued token like "option1", "opt2", "no3"
    const glued = tok.match(/^(?:option|opt|op|number|num|no|choice)(\d+)$/i);
    if (glued) {
      const n = Number.parseInt(glued[1], 10);
      if (n >= 1 && n <= optionCount) return n - 1;
    }

    if (OPTION_PREFIX_WORDS.has(tok) && i + 1 < tokens.length) {
      // Allow skipping filler words like "open the option 2" or "number is 3"
      for (let j = i + 1; j <= Math.min(tokens.length - 1, i + 2); j += 1) {
        const nextTok = tokens[j];
        if (nextTok === 'no' || nextTok === 'is' || nextTok === 'the' || nextTok === 'number') {
          continue;
        }
        const n = NUMBER_TOKEN_MAP.get(nextTok);
        // Avoid interpreting bare "no" in "no thanks" unless preceded by "option"/"number"
        if (n !== undefined && n >= 1 && n <= optionCount) {
          if (nextTok === 'no' && tok !== 'option' && tok !== 'number') continue;
          return n - 1;
        }
        break;
      }
    }
  }

  return null;
}

function parseBareNumber(tokens: string[], optionCount: number): number | null {
  if (optionCount <= 0 || tokens.length === 0) return null;

  // Strictly handle standalone 1-token or short "the second" / "please one" phrases
  if (tokens.length === 1) {
    const tok = tokens[0];
    if (tok === 'no' || tok === 'on') return null; // avoid accidental "no" / "on"
    const n = NUMBER_TOKEN_MAP.get(tok);
    if (n !== undefined && n >= 1 && n <= optionCount) return n - 1;
  }

  if (tokens.length === 2) {
    const [a, b] = tokens;
    if (OPTION_PREFIX_WORDS.has(a) || a === 'the' || a === 'a' || a === 'say' || a === 'hey') {
      const n = NUMBER_TOKEN_MAP.get(b);
      if (n !== undefined && n >= 1 && n <= optionCount && b !== 'no') return n - 1;
    }
    if (b === 'please' || b === 'one' || b === 'option' || b === 'wala' || b === 'वाला') {
      const n = NUMBER_TOKEN_MAP.get(a);
      if (n !== undefined && n >= 1 && n <= optionCount && a !== 'no') return n - 1;
    }
  }

  // Exact digit anywhere inside a short 1-3 word utterance ("give me 2", "i want 3")
  if (tokens.length <= 4) {
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) {
        const n = Number.parseInt(tok, 10);
        if (n >= 1 && n <= optionCount) return n - 1;
      }
    }
  }

  return null;
}

function matchScreenOptionByLabel(
  normalized: string,
  tokens: string[],
  screenOptions: VoiceOptionMatchCandidate[]
): number | null {
  if (!screenOptions.length || !normalized) return null;

  const spokenContent = tokens.filter((t) => !STOP_WORDS.has(t));
  if (!spokenContent.length) return null;

  let bestIndex = -1;
  let bestScore = 0;

  for (let i = 0; i < screenOptions.length; i += 1) {
    const opt = screenOptions[i];
    const candidates = [opt.label, opt.spokenLabel ?? '']
      .map(normalizeText)
      .filter(Boolean);

    for (const cand of candidates) {
      if (normalized === cand) {
        return i;
      }
      if (cand.length >= 3 && (normalized.includes(cand) || (normalized.length >= 4 && cand.includes(normalized)))) {
        const score = 0.9 + Math.min(cand.length, normalized.length) / 100;
        if (score > bestScore) {
          bestScore = score;
          bestIndex = i;
        }
        continue;
      }

      const candTokens = tokenize(cand).filter((t) => !STOP_WORDS.has(t));
      if (!candTokens.length) continue;

      let hits = 0;
      for (const st of spokenContent) {
        if (st.length < 3) continue;
        if (
          candTokens.some(
            (ct) => ct === st || (ct.length >= 4 && (ct.startsWith(st) || st.startsWith(ct)))
          )
        ) {
          hits += 1;
        }
      }

      if (hits > 0) {
        const score = hits / Math.min(candTokens.length, spokenContent.length);
        if (score >= 0.5 && score > bestScore) {
          bestScore = score;
          bestIndex = i;
        }
      }
    }
  }

  return bestIndex >= 0 ? bestIndex : null;
}

function matchGlobalPhrase(normalized: string, tokens: string[]): GlobalVoiceCommand | null {
  for (const entry of GLOBAL_PHRASES) {
    for (const phrase of entry.phrases) {
      const normPhrase = normalizeText(phrase);
      if (!normPhrase) continue;
      if (normalized === normPhrase) {
        return entry.command;
      }
      // Phrase boundary check using padded spaces (Unicode-safe, unlike ASCII \b)
      if (` ${normalized} `.includes(` ${normPhrase} `)) {
        return entry.command;
      }
    }
  }

  // Single strong keyword fuzzy prefix match (e.g. "emergencies" -> "emergency", "educate" -> "education")
  for (const tok of tokens) {
    if (tok.length < 4) continue;
    if (tok.startsWith('emerg')) return 'emergency';
    if (tok.startsWith('communic')) return 'communication';
    if (tok.startsWith('educat')) return 'education';
    if (tok.startsWith('routec')) return 'routecue';
    if (tok.startsWith('setting') || tok.startsWith('preferenc')) return 'settings';
    if (tok.startsWith('contrast')) return 'high-contrast';
  }

  return null;
}

function parseSingleTranscript(
  raw: string,
  optionCount: number,
  screenOptions: VoiceOptionMatchCandidate[]
): ParsedVoiceCommand {
  const normalized = normalizeText(raw);
  if (!normalized) {
    return { kind: 'unknown', raw };
  }

  const tokens = tokenize(normalized);

  // 0. Always honor exit / repeat / back commands first
  const quickGlobal = matchGlobalPhrase(normalized, tokens);
  if (
    quickGlobal === 'stop' ||
    quickGlobal === 'repeat' ||
    quickGlobal === 'read-screen' ||
    quickGlobal === 'back'
  ) {
    return { kind: 'global', command: quickGlobal, matchedText: raw };
  }

  // 1. Explicit "option 2" / "number two" / "select 3" / "open first"
  const explicitIdx = parseExplicitOption(tokens, optionCount);
  if (explicitIdx !== null) {
    return { kind: 'option', index: explicitIdx, matchedText: raw };
  }

  // 2. Direct short number / ordinal / STT homophone ("2", "too", "won", "three", "tree", "दो", "तीसरा")
  const bareIdx = parseBareNumber(tokens, optionCount);
  if (bareIdx !== null) {
    return { kind: 'option', index: bareIdx, matchedText: raw };
  }

  // 3. Active screen option label match (e.g., "first aid", "photosynthesis", "listen", "sign", "location", "aiims")
  const labelIdx = matchScreenOptionByLabel(normalized, tokens, screenOptions);
  if (labelIdx !== null) {
    return { kind: 'option', index: labelIdx, matchedText: raw };
  }

  // 4. Global navigation / accessibility commands
  if (quickGlobal) {
    return { kind: 'global', command: quickGlobal, matchedText: raw };
  }

  // 5. Fallback: if any single number word/homophone appears in a short phrase (<= 5 words)
  if (tokens.length <= 5) {
    for (const tok of tokens) {
      if (tok === 'no' || tok === 'on' || tok === 'to' || tok === 'for') continue;
      const n = NUMBER_TOKEN_MAP.get(tok);
      if (n !== undefined && n >= 1 && n <= optionCount) {
        return { kind: 'option', index: n - 1, matchedText: raw };
      }
    }
  }

  return { kind: 'unknown', raw };
}

/**
 * Parses one or more SpeechRecognition alternatives against both active screen options
 * and global commands. Picks the first confident match across all alternatives.
 */
export function parseVoiceCommand(
  input: string | string[],
  optionCount: number,
  screenOptions: VoiceOptionMatchCandidate[] = []
): ParsedVoiceCommand {
  const candidates = Array.isArray(input) ? input : [input];
  const primary = candidates[0] ?? '';

  for (const candidate of candidates) {
    const parsed = parseSingleTranscript(candidate, optionCount, screenOptions);
    if (parsed.kind !== 'unknown') {
      return parsed;
    }
  }

  return { kind: 'unknown', raw: primary };
}
