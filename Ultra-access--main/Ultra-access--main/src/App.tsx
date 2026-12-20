import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { VoiceCommandProvider } from './context/VoiceCommandContext';
import { AppHeader } from './components/layout/AppHeader';
import { ArchitecturalBackdrop } from './components/layout/ArchitecturalBackdrop';
import { LiveRegion } from './components/layout/LiveRegion';
import { NotificationStack } from './components/layout/NotificationStack';
import { PreferencesPanel } from './components/layout/PreferencesPanel';
import { SpeechControlBar } from './components/layout/SpeechControlBar';
import { VoiceCommandBar } from './components/layout/VoiceCommandBar';
import { HomeHub } from './components/modules/HomeHub';
import { RouteCueModule } from './components/modules/RouteCueModule';
import { AccessibleContentModule } from './components/modules/AccessibleContentModule';
import { InstitutionView } from './components/modules/InstitutionView';
import { CommunicationView } from './components/modules/CommunicationView';
import { EducationView } from './components/modules/EducationView';
import { EmergencyView } from './components/modules/EmergencyView';
import {
  institutionAdapter,
  readInitialConnectCodeFromUrl,
} from './services/institutionService';
import type { InstitutionConfig, ModuleId } from './types/platform';

const MODULE_TITLES: Record<ModuleId, string> = {
  home: 'Platform Home',
  routecue: 'RouteCue',
  content: 'Accessible Content',
  communication: 'Communication',
  education: 'Education',
  emergency: 'Emergency',
  services: 'Emergency',
  institution: 'Quick Connect',
};

const PlatformShell: React.FC = () => {
  const { preferences, announce, notify } = useAccessibility();

  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [routeCueRouteId, setRouteCueRouteId] = useState<string | undefined>('42');
  const [contentSampleDocId, setContentSampleDocId] = useState<string | undefined>(undefined);
  const [activeInstitution, setActiveInstitution] = useState<InstitutionConfig | null>(null);
  const [institutionSource, setInstitutionSource] = useState<'manual' | 'url' | 'qr' | 'nfc'>('manual');
  const [isConnecting, setIsConnecting] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);

  const navigate = useCallback(
    (module: ModuleId, context?: { routeId?: string; sampleDocId?: string }) => {
      if (context?.routeId) setRouteCueRouteId(context.routeId);
      if (context?.sampleDocId) setContentSampleDocId(context.sampleDocId);
      setActiveModule(module);

      if (preferences.autoAnnounce) {
        announce(`Navigated to ${MODULE_TITLES[module]}.`);
      }

      window.scrollTo({ top: 0, behavior: preferences.reducedMotion ? 'auto' : 'smooth' });
      window.setTimeout(() => {
        mainRef.current?.focus({ preventScroll: true });
      }, 60);
    },
    [announce, preferences.autoAnnounce, preferences.reducedMotion]
  );

  const handleQuickConnect = useCallback(
    async (
      rawCode: string,
      source: 'manual' | 'url' | 'qr' | 'nfc' = 'manual'
    ): Promise<string | null> => {
      const payload = institutionAdapter.parseAccessPayload(rawCode, source);
      if (!payload) {
        return 'Enter a code such as AIIMS-DELHI, BUS-42, or SCHOOL-01.';
      }

      setIsConnecting(true);
      try {
        const config = await institutionAdapter.resolveByCode(payload.resolvedCode);
        if (!config) {
          return `"${payload.resolvedCode}" was not found. Try ${institutionAdapter.listDemoCodes().join(', ')}.`;
        }

        setActiveInstitution(config);
        setInstitutionSource(source);

        if (typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          url.searchParams.set('connect', config.code);
          window.history.replaceState({}, '', url.toString());
        }

        notify(`Connected: ${config.code}`, config.sampleAnnouncement, 'success');

        if (config.linkedRouteId) setRouteCueRouteId(config.linkedRouteId);
        if (config.linkedSampleDocId) setContentSampleDocId(config.linkedSampleDocId);
        navigate('institution');
        return null;
      } finally {
        setIsConnecting(false);
      }
    },
    [navigate, notify]
  );

  useEffect(() => {
    const initialCode = readInitialConnectCodeFromUrl();
    if (initialCode) {
      void handleQuickConnect(initialCode, 'url');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleBackHome = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('connect');
      url.searchParams.delete('code');
      window.history.replaceState({}, '', url.toString());
    }
    navigate('home');
  };

  return (
    <VoiceCommandProvider onNavigate={(mod) => navigate(mod)} onBackHome={handleBackHome}>
      <div className="relative min-h-screen flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <ArchitecturalBackdrop />
        <LiveRegion />

        <div className="relative z-10 flex flex-col min-h-screen">
          <AppHeader
            activeModule={activeModule}
            onNavigate={(mod) => navigate(mod)}
          />

          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className="flex-1 w-full mx-auto max-w-[1120px] px-4 sm:px-6 pt-5 sm:pt-8 pb-16 focus:outline-none"
          >
            {activeModule === 'home' && (
              <HomeHub
                onNavigate={navigate}
                onQuickConnect={handleQuickConnect}
                isConnecting={isConnecting}
              />
            )}

            {activeModule === 'routecue' && (
              <RouteCueModule
                initialRouteId={routeCueRouteId}
                onBackHome={handleBackHome}
                fromInstitutionCode={activeInstitution?.code ?? null}
              />
            )}

            {activeModule === 'content' && (
              <AccessibleContentModule
                initialSampleDocId={contentSampleDocId}
                onBackHome={handleBackHome}
                fromInstitutionCode={activeInstitution?.code ?? null}
              />
            )}

            {activeModule === 'institution' && activeInstitution && (
              <InstitutionView
                institution={activeInstitution}
                accessSource={institutionSource}
                onBackHome={handleBackHome}
                onOpenRouteCue={(routeId) => navigate('routecue', { routeId })}
                onOpenContent={(sampleDocId) => navigate('content', { sampleDocId })}
              />
            )}

            {activeModule === 'communication' && (
              <CommunicationView onOpenEmergency={() => navigate('emergency')} />
            )}

            {activeModule === 'education' && <EducationView />}

            {(activeModule === 'emergency' || activeModule === 'services') && <EmergencyView />}
          </main>

          <VoiceCommandBar />
          <SpeechControlBar />
          <NotificationStack />
          <PreferencesPanel />
        </div>
      </div>
    </VoiceCommandProvider>
  );
};

export default function App() {
  return (
    <AccessibilityProvider>
      <PlatformShell />
    </AccessibilityProvider>
  );
}
