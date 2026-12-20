import { BILINGUAL_SAMPLE_GLOSSARY } from '../data/contentSamples';
import type {
  ContentConversionProvider,
  ContentInputPayload,
  ConversionMode,
  ConversionOutput,
  ConversionSection,
  ProcessedInputStats,
} from '../types/platform';

export const CONVERSION_MODE_META: Record<
  ConversionMode,
  { label: string; shortDesc: string; outputTag: string }
> = {
  'plain-summary': {
    label: 'Plain Language Summary',
    shortDesc: 'Extracts core sentences into shorter, easier-to-read prose.',
    outputTag: 'Simulated Extraction',
  },
  'structured-outline': {
    label: 'Structured Reading Outline',
    shortDesc: 'Groups text into clear headings for screen-reader navigation.',
    outputTag: 'Simulated Structure',
  },
  'alt-text-draft': {
    label: 'Screen-Reader Alt-Text Draft',
    shortDesc: 'Builds a structured description template from your supplied notes.',
    outputTag: 'Template Draft (Not Vision AI)',
  },
  'action-items': {
    label: 'Key Points & Action Steps',
    shortDesc: 'Finds times, deadlines, and instructions as an actionable checklist.',
    outputTag: 'Simulated Checklist',
  },
  'bilingual-glossary': {
    label: 'EN / HI Reference Glossary',
    shortDesc: 'Matches accessibility terms against a curated local Hindi–English glossary.',
    outputTag: 'Local Dictionary Match',
  },
};

/* -------------------------------------------------------------------------- */
/* Layer 1: Input Processing (deterministic normalization & statistics)       */
/* -------------------------------------------------------------------------- */

export function preprocessInput(payload: ContentInputPayload): ProcessedInputStats {
  const cleanedText = payload.rawText.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  const words = cleanedText ? cleanedText.split(/\s+/).filter(Boolean) : [];
  const paragraphs = cleanedText
    ? cleanedText
        .split(/\n{2,}|\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const sentences = cleanedText
    ? cleanedText
        .split(/(?<=[.!?।])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 4)
    : [];

  const lower = cleanedText.toLowerCase();
  const detectedTerms = BILINGUAL_SAMPLE_GLOSSARY.filter((entry) =>
    lower.includes(entry.en.toLowerCase())
  ).map((entry) => entry.en);

  const hasHindiScript = /[\u0900-\u097F]/.test(cleanedText);

  return {
    cleanedText,
    wordCount: words.length,
    characterCount: cleanedText.length,
    sentenceCount: sentences.length,
    paragraphCount: paragraphs.length,
    estimatedReadingMinutes: Math.max(1, Math.ceil(words.length / 180)),
    detectedTerms,
    hasHindiScript,
  };
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 4);
}

function shortenSentence(sentence: string): string {
  return sentence
    .replace(/\bwith respect to\b/gi, 'about')
    .replace(/\bsubsequently\b/gi, 'then')
    .replace(/\bcommence\b/gi, 'start')
    .replace(/\butilize\b/gi, 'use')
    .replace(/\bprior to\b/gi, 'before')
    .replace(/\badditional assistance\b/gi, 'extra help')
    .replace(/\bproceed directly to\b/gi, 'go straight to')
    .replace(/\bapproximately\b/gi, 'about');
}

/* -------------------------------------------------------------------------- */
/* Layer 2: Deterministic Client-Side Conversion Provider                     */
/* -------------------------------------------------------------------------- */

export class SimulatedContentConverter implements ContentConversionProvider {
  readonly id = 'local-deterministic-v1';
  readonly name = 'Deterministic Client-Side Prototype';
  readonly isSimulated = true;
  readonly disclosure =
    'Simulated output generated locally with deterministic text rules. No external AI model was called.';

  async convert(
    processed: ProcessedInputStats,
    mode: ConversionMode,
    input: ContentInputPayload
  ): Promise<ConversionOutput> {
    // Brief predictable delay to surface accessible loading announcement cleanly
    await new Promise((resolve) => setTimeout(resolve, 260));

    const sentences = splitSentences(processed.cleanedText);
    const meta = CONVERSION_MODE_META[mode];
    const sections: ConversionSection[] = [];
    let title = '';
    let summaryLine = '';

    if (mode === 'plain-summary') {
      title = 'Plain Language Summary (Simulated)';
      const picked = sentences.slice(0, Math.min(4, sentences.length)).map(shortenSentence);
      summaryLine = `Extracted ${picked.length} key sentence${picked.length === 1 ? '' : 's'} using local rules (not AI paraphrasing).`;
      sections.push({
        heading: 'Core Message',
        body: picked.length ? picked : [processed.cleanedText],
        kind: 'paragraph',
      });
      if (sentences.length > 4) {
        sections.push({
          heading: 'Additional Detail Kept for Reference',
          body: sentences.slice(4, 7).map(shortenSentence),
          kind: 'list',
        });
      }
    } else if (mode === 'structured-outline') {
      title = 'Screen-Reader Reading Outline (Simulated)';
      summaryLine = `Organized ${sentences.length} sentence${sentences.length === 1 ? '' : 's'} into navigable heading blocks.`;
      const firstBatch = sentences.slice(0, Math.max(1, Math.ceil(sentences.length / 3)));
      const secondBatch = sentences.slice(
        firstBatch.length,
        firstBatch.length + Math.max(1, Math.ceil(sentences.length / 3))
      );
      const thirdBatch = sentences.slice(firstBatch.length + secondBatch.length);

      sections.push({ heading: '1. Overview & Purpose', body: firstBatch, kind: 'list' });
      if (secondBatch.length) {
        sections.push({ heading: '2. Key Requirements & Access Details', body: secondBatch, kind: 'list' });
      }
      if (thirdBatch.length) {
        sections.push({ heading: '3. Next Steps & Contact Notes', body: thirdBatch, kind: 'list' });
      }
    } else if (mode === 'alt-text-draft') {
      title = 'Alt-Text & Audio Description Draft (Template)';
      summaryLine =
        'Constructed purely from text/metadata you entered. No image pixels were analyzed by AI.';
      const subjectLabel = input.fileName
        ? `Source file reference: ${input.fileName}`
        : 'User-provided visual description notes';
      const context = input.contextHint?.trim() || 'Not specified — add location or purpose for clarity.';
      const shortDraft = sentences[0]
        ? shortenSentence(sentences[0]).slice(0, 140)
        : processed.cleanedText.slice(0, 140);

      sections.push({
        heading: 'Short Alt-Text Draft (Under 140 characters)',
        body: [`${shortDraft}${processed.cleanedText.length > 140 ? '…' : ''}`],
        kind: 'paragraph',
      });
      sections.push({
        heading: 'Extended Description Checklist',
        body: [
          subjectLabel,
          `Context provided: ${context}`,
          'Review step: Verify foreground text, signage, numbers, and contrast details manually before publishing.',
        ],
        kind: 'checklist',
      });
    } else if (mode === 'action-items') {
      title = 'Key Points & Action Steps (Simulated)';
      const actionKeywords =
        /\b(must|please|carry|submit|use|visit|board|alert|register|proceed|call|schedule|confirm|allow|keep|am|pm|\d{1,2}:\d{2})\b/i;
      const matches = sentences.filter((s) => actionKeywords.test(s));
      const fallback = sentences.slice(0, Math.min(4, sentences.length));
      const items = matches.length ? matches : fallback;

      const timeMatches =
        processed.cleanedText.match(/\b(\d{1,2}:\d{2}\s?(?:AM|PM)?|\d+\s?(?:minutes?|days?|hours?))\b/gi) ??
        [];

      summaryLine = `Detected ${items.length} action-oriented line${items.length === 1 ? '' : 's'} and ${timeMatches.length} time/duration cue${timeMatches.length === 1 ? '' : 's'}.`;
      sections.push({
        heading: 'Action Checklist',
        body: items.map(shortenSentence),
        kind: 'checklist',
      });
      if (timeMatches.length) {
        sections.push({
          heading: 'Times & Durations Found',
          body: Array.from(new Set(timeMatches)),
          kind: 'list',
        });
      }
    } else {
      title = 'Bilingual Reference Glossary Match (EN / HI)';
      const lower = processed.cleanedText.toLowerCase();
      const matchedEntries = BILINGUAL_SAMPLE_GLOSSARY.filter((entry) =>
        lower.includes(entry.en.toLowerCase())
      );
      summaryLine = matchedEntries.length
        ? `Matched ${matchedEntries.length} accessibility term${matchedEntries.length === 1 ? '' : 's'} against the local dictionary (not machine translation).`
        : 'No exact terms from the sample dictionary matched. Showing core starter accessibility terms.';

      const listToShow = matchedEntries.length
        ? matchedEntries
        : BILINGUAL_SAMPLE_GLOSSARY.slice(0, 6);

      sections.push({
        heading: matchedEntries.length ? 'Matched Terms in Your Text' : 'Starter Reference Terms',
        body: listToShow.map((item) => `${item.en} — ${item.hi}: ${item.explanation}`),
        kind: 'glossary',
      });
      sections.push({
        heading: 'Original Text Preserved (Untranslated)',
        body: [
          'Full machine translation requires connecting a verified server-side AI translation adapter.',
          ...sentences.slice(0, 2),
        ],
        kind: 'paragraph',
      });
    }

    const plainTextForSpeech = [
      title,
      'Note: this is a simulated local output, not AI-generated.',
      ...sections.flatMap((sec) => [sec.heading, ...sec.body]),
    ].join('. ');

    const outputWordCount = sections
      .flatMap((sec) => sec.body)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;

    return {
      id: `sim-${Date.now()}`,
      mode,
      modeLabel: meta.label,
      title,
      summaryLine,
      sections,
      plainTextForSpeech,
      inputWordCount: processed.wordCount,
      outputWordCount,
      generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSimulated: true,
      providerName: this.name,
      providerNotice: this.disclosure,
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Layer 3: Replaceable Integration Factory                                   */
/* -------------------------------------------------------------------------- */

export interface ConverterAdapterConfig {
  endpointUrl?: string;
}

export function createContentConverter(
  _config?: ConverterAdapterConfig
): ContentConversionProvider {
  // Future integration: when a server-side /api/convert endpoint is configured,
  // return an ApiContentConverter implementing ContentConversionProvider.
  // For this prototype, always return the transparent local deterministic provider.
  return new SimulatedContentConverter();
}

export const defaultContentConverter = createContentConverter();
