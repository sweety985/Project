import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Pause,
  Play,
  Square,
  Upload,
  Copy,
  Download,
  Info,
  Layers,
  FileText,
  Sparkles,
  Check,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { SAMPLE_DOCUMENTS } from '../../data/contentSamples';
import {
  CONVERSION_MODE_META,
  defaultContentConverter,
  preprocessInput,
} from '../../services/contentConverterService';
import type {
  ConversionInputKind,
  ConversionMode,
  ConversionOutput,
} from '../../types/platform';
import {
  Button,
  Card,
  DisclosureBanner,
  EmptyState,
  ErrorNotice,
  LoadingBlock,
} from '../ui/Primitives';

interface AccessibleContentModuleProps {
  initialSampleDocId?: string;
  onBackHome: () => void;
  fromInstitutionCode?: string | null;
}

const MODE_KEYS: ConversionMode[] = [
  'plain-summary',
  'structured-outline',
  'alt-text-draft',
  'action-items',
  'bilingual-glossary',
];

export const AccessibleContentModule: React.FC<AccessibleContentModuleProps> = ({
  initialSampleDocId,
  onBackHome,
  fromInstitutionCode,
}) => {
  const {
    speak,
    pause,
    resume,
    stop,
    isSpeaking,
    isPaused,
    speechSupported,
    notify,
    announce,
  } = useAccessibility();

  const initialDoc =
    SAMPLE_DOCUMENTS.find((d) => d.id === initialSampleDocId) ?? SAMPLE_DOCUMENTS[0];

  const [inputText, setInputText] = useState(initialDoc.content);
  const [sourceKind, setSourceKind] = useState<ConversionInputKind>('text');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [contextHint, setContextHint] = useState('');
  const [selectedMode, setSelectedMode] = useState<ConversionMode>(initialDoc.recommendedMode);
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<ConversionOutput | null>(null);
  const [copied, setCopied] = useState(false);
  const [showArchInfo, setShowArchInfo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync if user jumps here from an institution circular link
  useEffect(() => {
    if (!initialSampleDocId) return;
    const found = SAMPLE_DOCUMENTS.find((d) => d.id === initialSampleDocId);
    if (found) {
      setInputText(found.content);
      setSourceKind('text');
      setFileName(undefined);
      setSelectedMode(found.recommendedMode);
      setOutput(null);
      announce(`Loaded sample document: ${found.title}`);
    }
  }, [initialSampleDocId, announce]);

  // Stage 1: Deterministic input processing stats
  const processed = useMemo(
    () =>
      preprocessInput({
        rawText: inputText,
        sourceKind,
        fileName,
        contextHint,
      }),
    [inputText, sourceKind, fileName, contextHint]
  );

  const handleLoadSample = (docId: string) => {
    const doc = SAMPLE_DOCUMENTS.find((d) => d.id === docId);
    if (!doc) return;
    setInputText(doc.content);
    setSourceKind('text');
    setFileName(undefined);
    setSelectedMode(doc.recommendedMode);
    setError(null);
    setOutput(null);
    notify('Sample Loaded', `${doc.title} is ready to convert.`, 'info');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 512 * 1024) {
      setError('Please select a plain text file under 512 KB for this client-side prototype.');
      return;
    }

    const allowedExt = /\.(txt|md|csv|json)$/i;
    if (!allowedExt.test(file.name)) {
      setError(
        'This client-side prototype reads .txt, .md, .csv, and .json files directly. PDF/image OCR requires connecting a server-side AI extraction adapter.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setInputText(content);
      setSourceKind('document-file');
      setFileName(file.name);
      setError(null);
      setOutput(null);
      notify('File Loaded', `Read ${file.name} locally in your browser.`, 'success');
    };
    reader.onerror = () => {
      setError('Unable to read that file. Please try another plain text document.');
    };
    reader.readAsText(file);
  };

  const handleConvert = async () => {
    setError(null);
    if (!processed.cleanedText) {
      setError('Enter or load some text before running the conversion.');
      return;
    }

    setIsConverting(true);
    announce(`Running simulated ${CONVERSION_MODE_META[selectedMode].label}.`);
    try {
      const result = await defaultContentConverter.convert(processed, selectedMode, {
        rawText: inputText,
        sourceKind,
        fileName,
        contextHint,
      });
      setOutput(result);
      announce('Simulated output generated and ready to read.');
    } catch {
      setError('Conversion could not complete. Please verify your input text and try again.');
    } finally {
      setIsConverting(false);
    }
  };

  const formatOutputAsPlainText = (res: ConversionOutput): string => {
    const lines = [
      res.title,
      `[${res.providerNotice}]`,
      '',
      res.summaryLine,
      '',
    ];
    res.sections.forEach((sec) => {
      lines.push(sec.heading.toUpperCase());
      sec.body.forEach((item) => {
        lines.push(sec.kind === 'list' || sec.kind === 'checklist' || sec.kind === 'glossary' ? `- ${item}` : item);
      });
      lines.push('');
    });
    return lines.join('\n');
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(formatOutputAsPlainText(output));
      setCopied(true);
      notify('Copied', 'Simulated output copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Copy Failed', 'Clipboard access was blocked by the browser.', 'warning');
    }
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([formatOutputAsPlainText(output)], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `accessible-${output.mode}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Downloaded', 'Saved accessible text summary locally.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Accessible Content — Modular Converter
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {fromInstitutionCode ? `Linked from ${fromInstitutionCode} · ` : ''}Input processing, conversion logic, and output rendering cleanly separated.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowArchInfo((prev) => !prev)}
          aria-expanded={showArchInfo}
        >
          <Layers className="w-4 h-4" aria-hidden="true" />
          {showArchInfo ? 'Hide Provider Layer' : 'Inspect API Layer'}
        </Button>
      </div>

      {/* Mandatory Transparent Simulation Banner */}
      <DisclosureBanner
        tone="warning"
        icon={<Info className="w-5 h-5" />}
        title="Simulated Client-Side Transformations Only"
        description={defaultContentConverter.disclosure}
      />

      {/* Optional Replaceable API Architecture Drawer */}
      {showArchInfo && (
        <Card padding="md" className="space-y-3">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Replaceable AI Integration Layer
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            The UI talks exclusively to the <span className="font-mono-data">ContentConversionProvider</span> interface.
            In this prototype, <span className="font-mono-data">SimulatedContentConverter</span> runs deterministic
            rules in the browser with no API keys or external calls.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { step: '1. Input Processing', desc: 'preprocessInput() normalizes whitespace, counts words, detects Hindi script and glossary terms.' },
              { step: '2. Conversion Logic', desc: 'Swappable provider contract (local deterministic rules now; server-side /api/convert later).' },
              { step: '3. Output Rendering', desc: 'Unified sections renderer with simulation labeling, clipboard copy, download, and TTS playback.' },
            ].map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl p-3.5"
                style={{
                  backgroundColor: 'var(--surface-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <p className="font-bold text-[var(--text-primary)]">{stage.step}</p>
                <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">{stage.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Two-Column Pipeline Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stage 1 & 2: Input Processing + Mode Selection */}
        <section className="lg:col-span-6 space-y-5" aria-label="Input processing and conversion options">
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                1. Input Processing
              </h2>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleFileChange}
                  className="sr-only"
                  id="doc-upload-input"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Load .txt File
                </Button>
              </div>
            </div>

            {/* Sample Document Buttons */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Or load a realistic Indian institutional sample:
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_DOCUMENTS.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => handleLoadSample(doc.id)}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer text-left"
                    style={{
                      backgroundColor: 'var(--surface-secondary)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {doc.category}: {doc.sourceInstitution}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="content-input-area" className="block text-xs font-semibold text-[var(--text-secondary)]">
                Source Text {fileName ? `(${fileName})` : ''}
              </label>
              <textarea
                id="content-input-area"
                rows={7}
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  setSourceKind('text');
                  if (fileName) setFileName(undefined);
                }}
                placeholder="Paste a hospital notice, bus advisory, school circular, or image description notes here…"
                className="uap-input w-full rounded-xl p-3.5 text-sm leading-relaxed resize-y"
              />
            </div>

            {/* Optional context hint for Alt-Text Draft */}
            {selectedMode === 'alt-text-draft' && (
              <div className="space-y-1.5">
                <label htmlFor="alt-context-hint" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Image Context Hint (optional — no pixels are analyzed)
                </label>
                <input
                  id="alt-context-hint"
                  type="text"
                  value={contextHint}
                  onChange={(e) => setContextHint(e.target.value)}
                  placeholder="e.g., Bus stop signboard outside AIIMS Gate 2"
                  className="uap-input w-full min-h-[44px] rounded-xl px-3.5 text-sm"
                />
              </div>
            )}

            {/* Preprocessed input metrics */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-mono-data">
              <span>{processed.wordCount} words</span>
              <span>{processed.sentenceCount} sentences</span>
              <span>~{processed.estimatedReadingMinutes} min read</span>
              <span>{processed.detectedTerms.length} glossary hits</span>
              {processed.hasHindiScript && <span>Devanagari detected</span>}
            </div>
          </Card>

          <Card padding="md" className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              2. Conversion Mode
            </h2>

            <fieldset className="space-y-2">
              <legend className="sr-only">Choose a simulated conversion mode</legend>
              {MODE_KEYS.map((modeKey) => {
                const meta = CONVERSION_MODE_META[modeKey];
                const active = selectedMode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedMode(modeKey)}
                    className="w-full text-left rounded-xl p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-subtle)',
                      border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)]">{meta.label}</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {meta.shortDesc}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--text-muted)] whitespace-nowrap shrink-0 mt-0.5">
                      {meta.outputTag}
                    </span>
                  </button>
                );
              })}
            </fieldset>

            {error && (
              <ErrorNotice
                title="Input Notice"
                message={error}
                onDismiss={() => setError(null)}
              />
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleConvert()}
                disabled={isConverting}
                className="flex-1 sm:flex-initial"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {isConverting ? 'Processing Locally…' : 'Run Simulated Conversion'}
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setInputText('');
                  setOutput(null);
                  setFileName(undefined);
                  setError(null);
                }}
              >
                Clear
              </Button>
            </div>
          </Card>
        </section>

        {/* Stage 3: Output Rendering */}
        <section className="lg:col-span-6 space-y-4" aria-label="Converted accessible output">
          {isConverting ? (
            <LoadingBlock label="Running deterministic client-side transformation" rows={5} />
          ) : !output ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title="3. Output Rendering Ready"
              description="Run a simulated conversion on the left to generate structured headings, action items, or plain-language excerpts labeled clearly as local prototype output."
              action={
                <Button variant="soft" size="sm" onClick={() => void handleConvert()}>
                  Convert Loaded Sample
                </Button>
              }
            />
          ) : (
            <Card padding="lg" className="space-y-5">
              {/* Clear Simulated Header */}
              <div className="space-y-2 pb-4 border-b border-[var(--border-subtle)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--status-unverified-bg)',
                      color: 'var(--status-unverified-fg)',
                      border: '1px solid var(--status-unverified-border)',
                    }}
                  >
                    <Info className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simulated Output (Not AI-Generated)</span>
                  </span>
                  <span className="text-xs font-mono-data text-[var(--text-muted)]">
                    {output.generatedAt}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {output.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {output.summaryLine}
                </p>

                {/* Metrics */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono-data text-[var(--text-muted)] pt-1">
                  <span>Input: {output.inputWordCount} words</span>
                  <span>Output: {output.outputWordCount} words</span>
                  <span>Provider: {output.providerName}</span>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!speechSupported}
                  onClick={() => speak(output.plainTextForSpeech, output.modeLabel)}
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  Read Aloud
                </Button>
                {isSpeaking && (
                  <>
                    <Button variant="secondary" size="sm" onClick={isPaused ? resume : pause}>
                      {isPaused ? <Play className="w-4 h-4" aria-hidden="true" /> : <Pause className="w-4 h-4" aria-hidden="true" />}
                      {isPaused ? 'Resume' : 'Pause'}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={stop}>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      Stop
                    </Button>
                  </>
                )}
                <Button variant="secondary" size="sm" onClick={() => void handleCopy()}>
                  {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleDownload}>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Download .txt
                </Button>
              </div>

              {/* Rendered Sections */}
              <div className="space-y-5 pt-2">
                {output.sections.map((section, idx) => (
                  <div key={`${section.heading}-${idx}`} className="space-y-2">
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {section.heading}
                    </h3>
                    {section.kind === 'paragraph' ? (
                      <div className="space-y-2.5 text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                        {section.body.map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    ) : section.kind === 'checklist' ? (
                      <ul className="space-y-2 text-sm text-[var(--text-primary)] leading-relaxed">
                        {section.body.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span
                              className="mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 text-[10px] font-bold"
                              style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}
                              aria-hidden="true"
                            >
                              ✓
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-primary)] leading-relaxed">
                        {section.body.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
};
