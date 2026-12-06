import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppTab,
  CustomSoundMeta,
  GoalNote,
  NoxAuditReport,
  NoxChatMessage,
  NoxFormState,
  UserProfile,
  WorkoutAlarm,
  WorkoutSession,
  WorkoutSplit,
} from './types/workout';
import { createInitialState } from './data/starterData';
import { TopBarAndNav } from './components/TopBarAndNav';
import { ProfileDrawer } from './components/ProfileDrawer';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TodayView } from './components/TodayView';
import { ProgressView } from './components/ProgressView';
import { PlanView } from './components/PlanView';
import { NoxView } from './components/NoxView';
import { SessionLoggerModal } from './components/SessionLoggerModal';
import { AlarmRingingModal } from './components/AlarmRingingModal';
import { useOnlineStatus, usePushAlarms } from './hooks/usePWA';

const STORAGE_KEY = 'noxform-state-v2-nox-plan';
const LEGACY_STORAGE_KEY = 'noxform-state-v1';

function loadState(): NoxFormState {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Carry over any previously imported custom sounds or user-configured alarms from v1
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Partial<NoxFormState>;
        return {
          ...fallback,
          customSounds: Array.isArray(legacy.customSounds) ? legacy.customSounds : [],
          defaultAlarmSoundId: legacy.defaultAlarmSoundId || fallback.defaultAlarmSoundId,
          profile: {
            ...fallback.profile,
            displayName: legacy.profile?.displayName || fallback.profile.displayName,
            weightUnit: legacy.profile?.weightUnit || fallback.profile.weightUnit,
          },
        };
      }
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<NoxFormState>;
    return {
      ...fallback,
      ...parsed,
      profile: { ...fallback.profile, ...(parsed.profile || {}) },
      splits: Array.isArray(parsed.splits) ? parsed.splits : fallback.splits,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : fallback.sessions,
      goalNotes: Array.isArray(parsed.goalNotes) ? parsed.goalNotes : fallback.goalNotes,
      alarms: Array.isArray(parsed.alarms) ? parsed.alarms : fallback.alarms,
      customSounds: Array.isArray(parsed.customSounds) ? parsed.customSounds : [],
      noxChat:
        Array.isArray(parsed.noxChat) && parsed.noxChat.length > 0
          ? parsed.noxChat
          : fallback.noxChat,
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [state, setState] = useState<NoxFormState>(loadState);
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [loggerOpen, setLoggerOpen] = useState(false);
  const [loggerSplitId, setLoggerSplitId] = useState<string | undefined>(undefined);
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(null);

  const [ringingAlarm, setRingingAlarm] = useState<WorkoutAlarm | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const firedMinuteRef = useRef<Record<string, string>>({});
  const snoozeTimerRef = useRef<number | null>(null);

  const isOnline = useOnlineStatus();
  const pushState = usePushAlarms(state.alarms, state.splits);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota fallback
    }
  }, [state]);

  // Trigger ringing alarm from URL query param (?ringAlarm=id) or Service Worker message
  useEffect(() => {
    const triggerById = (alarmId?: string) => {
      const found =
        state.alarms.find((a) => a.id === alarmId) ||
        state.alarms.find((a) => a.enabled) || {
          id: alarmId || 'push-alarm',
          label: 'NoxForm Workout Alarm',
          time: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          }),
          daysOfWeek: [],
          enabled: true,
          soundId: state.defaultAlarmSoundId,
          snoozeMin: 10,
        };
      setRingingAlarm(found);
    };

    const params = new URLSearchParams(window.location.search);
    const paramAlarmId = params.get('ringAlarm');
    if (paramAlarmId) {
      triggerById(paramAlarmId);
      params.delete('ringAlarm');
      const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'NOXFORM_RING_ALARM') {
        triggerById(event.data.alarmId);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
      return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
    }
    return undefined;
  }, [state.alarms, state.defaultAlarmSoundId]);

  // Foreground precision workout alarm clock (runs every second while app is open)
  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const timeKey = `${hh}:${mm}`;
      const dow = now.getDay();
      const dateStamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()} ${timeKey}`;

      for (const alarm of state.alarms) {
        if (!alarm.enabled) continue;
        if (alarm.time !== timeKey) continue;
        if (alarm.daysOfWeek.length > 0 && !alarm.daysOfWeek.includes(dow)) continue;
        if (firedMinuteRef.current[alarm.id] === dateStamp) continue;

        firedMinuteRef.current[alarm.id] = dateStamp;
        setRingingAlarm(alarm);

        // Also mirror a browser notification if tab is backgrounded
        if (
          document.hidden &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(alarm.label || 'NoxForm Workout Alarm', {
              body: 'Your workout session is ready to start.',
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Non-fatal
          }
        }
        break;
      }
    };

    const interval = window.setInterval(checkAlarms, 1000);
    return () => window.clearInterval(interval);
  }, [state.alarms]);

  // --- State Handlers ---
  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({ ...prev, profile }));
  };

  const handleAddGoalNote = (note: Omit<GoalNote, 'id' | 'updatedAt'>) => {
    const next: GoalNote = {
      ...note,
      id: `goal-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, goalNotes: [next, ...prev.goalNotes] }));
    showToast('Goal note saved to Profile.');
  };

  const handleUpdateGoalNote = (id: string, patch: Partial<GoalNote>) => {
    setState((prev) => ({
      ...prev,
      goalNotes: prev.goalNotes.map((g) =>
        g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g
      ),
    }));
  };

  const handleDeleteGoalNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      goalNotes: prev.goalNotes.filter((g) => g.id !== id),
    }));
    showToast('Goal note removed.');
  };

  const handleAddSplit = (split: Omit<WorkoutSplit, 'id'>) => {
    const next: WorkoutSplit = { ...split, id: `split-${Date.now()}` };
    setState((prev) => ({ ...prev, splits: [...prev.splits, next], isSampleData: false }));
    showToast(`Added "${split.name}" to your personal plan.`);
  };

  const handleUpdateSplit = (id: string, split: Omit<WorkoutSplit, 'id'>) => {
    setState((prev) => ({
      ...prev,
      splits: prev.splits.map((s) => (s.id === id ? { ...split, id } : s)),
    }));
    showToast(`Updated "${split.name}".`);
  };

  const handleDeleteSplit = (id: string) => {
    setState((prev) => ({
      ...prev,
      splits: prev.splits.filter((s) => s.id !== id),
    }));
    showToast('Workout split removed.');
  };

  const handleOpenLogger = (splitId?: string) => {
    setEditingSession(null);
    setLoggerSplitId(splitId);
    setLoggerOpen(true);
  };

  const handleEditSession = (session: WorkoutSession) => {
    setEditingSession(session);
    setLoggerSplitId(session.splitId);
    setLoggerOpen(true);
  };

  const handleSaveSession = (
    payload: Omit<WorkoutSession, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === existingId ? { ...s, ...payload } : s
        ),
        isSampleData: false,
      }));
      showToast('Workout session updated.');
    } else {
      const next: WorkoutSession = {
        ...payload,
        id: `sess-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        sessions: [next, ...prev.sessions],
        isSampleData: false,
      }));
      showToast('Workout session logged. Charts updated.');
    }
  };

  const handleDeleteSession = (id: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
    }));
    showToast('Session deleted.');
  };

  const handleAddAlarm = (alarm: Omit<WorkoutAlarm, 'id'>) => {
    const next: WorkoutAlarm = { ...alarm, id: `alarm-${Date.now()}` };
    setState((prev) => ({ ...prev, alarms: [...prev.alarms, next] }));
  };

  const handleUpdateAlarm = (id: string, patch: Partial<WorkoutAlarm>) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const handleDeleteAlarm = (id: string) => {
    setState((prev) => ({
      ...prev,
      alarms: prev.alarms.filter((a) => a.id !== id),
    }));
    showToast('Alarm removed.');
  };

  const handleSetDefaultSound = (soundId: string) => {
    setState((prev) => ({ ...prev, defaultAlarmSoundId: soundId }));
  };

  const handleAddCustomSound = (sound: CustomSoundMeta) => {
    setState((prev) => ({
      ...prev,
      customSounds: [sound, ...prev.customSounds],
    }));
  };

  const handleDeleteCustomSound = (id: string) => {
    setState((prev) => ({
      ...prev,
      customSounds: prev.customSounds.filter((s) => s.id !== id),
      defaultAlarmSoundId:
        prev.defaultAlarmSoundId === id ? 'horizon' : prev.defaultAlarmSoundId,
      alarms: prev.alarms.map((a) =>
        a.soundId === id ? { ...a, soundId: 'horizon' } : a
      ),
    }));
    showToast('Custom notification sound removed.');
  };

  const handleSnoozeAlarm = (minutes: number) => {
    if (!ringingAlarm) return;
    const snoozedAlarm = ringingAlarm;
    setRingingAlarm(null);
    if (snoozeTimerRef.current !== null) {
      window.clearTimeout(snoozeTimerRef.current);
    }
    snoozeTimerRef.current = window.setTimeout(() => {
      setRingingAlarm(snoozedAlarm);
    }, minutes * 60_000);
    showToast(`Alarm snoozed for ${minutes} minutes.`);
  };

  const handleClearSampleData = () => {
    setState((prev) => ({
      ...prev,
      sessions: [],
      noxReport: null,
      isSampleData: false,
    }));
    showToast('Cleared sample workout logs. Your personal splits and goals remain.');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noxform-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported NoxForm backup JSON.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<NoxFormState>;
      if (!parsed.splits || !parsed.sessions) {
        showToast('Invalid backup file format.');
        return;
      }
      setState((prev) => ({ ...prev, ...parsed }));
      showToast('Backup restored successfully.');
    } catch {
      showToast('Could not read backup JSON file.');
    }
  };

  const handleUpdateNoxReport = (report: NoxAuditReport) => {
    setState((prev) => ({ ...prev, noxReport: report }));
  };

  const handleAppendChat = (messages: NoxChatMessage[]) => {
    setState((prev) => ({ ...prev, noxChat: [...prev.noxChat, ...messages] }));
  };

  const handleClearChat = () => {
    setState((prev) => ({
      ...prev,
      noxChat: [
        {
          id: `nox-reset-${Date.now()}`,
          role: 'assistant',
          content:
            'Chat cleared. Ask me anything about your personal plan, workout progress, or recovery.',
          timestamp: new Date().toISOString(),
        },
      ],
    }));
  };

  const ringingSplitName = ringingAlarm?.splitId
    ? state.splits.find((s) => s.id === ringingAlarm.splitId)?.name
    : undefined;

  return (
    <div className="min-h-screen obsidian-canvas text-[#F4F6FA] flex flex-col">
      <TopBarAndNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        displayName={state.profile.displayName}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        enabledAlarmsCount={state.alarms.filter((a) => a.enabled).length}
        activeGoalsCount={state.goalNotes.filter((g) => !g.completed).length}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-9 pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-14">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'today' && (
              <TodayView
                profile={state.profile}
                splits={state.splits}
                sessions={state.sessions}
                goalNotes={state.goalNotes}
                alarms={state.alarms}
                noxReport={state.noxReport}
                onStartLogSession={handleOpenLogger}
                onEditSession={handleEditSession}
                onDeleteSession={handleDeleteSession}
                onNavigateTab={setActiveTab}
                onOpenProfile={() => setProfileOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressView
                sessions={state.sessions}
                splits={state.splits}
                weightUnit={state.profile.weightUnit}
                onNavigateTab={setActiveTab}
                onStartLogSession={() => handleOpenLogger()}
              />
            )}

            {activeTab === 'plan' && (
              <PlanView
                splits={state.splits}
                onAddSplit={handleAddSplit}
                onUpdateSplit={handleUpdateSplit}
                onDeleteSplit={handleDeleteSplit}
                onStartLogSession={handleOpenLogger}
              />
            )}

            {activeTab === 'nox' && (
              <NoxView
                appState={state}
                onUpdateReport={handleUpdateNoxReport}
                onAppendChat={handleAppendChat}
                onClearChat={handleClearChat}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Top-Left Profile & Goal Notes Drawer */}
      <ProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={state.profile}
        onUpdateProfile={handleUpdateProfile}
        goalNotes={state.goalNotes}
        onAddGoalNote={handleAddGoalNote}
        onUpdateGoalNote={handleUpdateGoalNote}
        onDeleteGoalNote={handleDeleteGoalNote}
      />

      {/* Top-Right Settings, Alarms & Custom Audio Importer Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        alarms={state.alarms}
        splits={state.splits}
        defaultSoundId={state.defaultAlarmSoundId}
        customSounds={state.customSounds}
        onSetDefaultSound={handleSetDefaultSound}
        onAddCustomSound={handleAddCustomSound}
        onDeleteCustomSound={handleDeleteCustomSound}
        onAddAlarm={handleAddAlarm}
        onUpdateAlarm={handleUpdateAlarm}
        onDeleteAlarm={handleDeleteAlarm}
        onTestRingAlarm={(alarm) => {
          setSettingsOpen(false);
          setRingingAlarm(alarm);
        }}
        pushState={pushState}
        isSampleData={state.isSampleData}
        onClearSampleData={handleClearSampleData}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onNotifyToast={showToast}
      />

      {/* Workout Session Logger Modal */}
      <SessionLoggerModal
        open={loggerOpen}
        onClose={() => setLoggerOpen(false)}
        splits={state.splits}
        sessions={state.sessions}
        initialSplitId={loggerSplitId}
        editingSession={editingSession}
        weightUnit={state.profile.weightUnit}
        onSaveSession={handleSaveSession}
      />

      {/* Full-Screen Frosted Alarm Ringing Overlay */}
      <AlarmRingingModal
        alarm={ringingAlarm}
        splitName={ringingSplitName}
        customSounds={state.customSounds}
        onDismiss={() => setRingingAlarm(null)}
        onSnooze={handleSnoozeAlarm}
        onStartWorkout={(splitId) => {
          setRingingAlarm(null);
          setActiveTab('today');
          handleOpenLogger(splitId);
        }}
      />

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-[calc(86px+env(safe-area-inset-bottom))] md:bottom-5 left-4 z-40 px-4 py-2 rounded-[16px] bg-[#92400E]/90 border border-[#F59E0B]/40 backdrop-blur-md text-xs font-medium text-[#FEF3C7]"
        >
          Offline mode — local logs and alarms remain available.
        </div>
      )}

      {/* Confirmation Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            role="status"
            className="fixed bottom-[calc(86px+env(safe-area-inset-bottom))] md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-[60] oneui-sheet rounded-[18px] px-4 py-3 text-xs font-medium text-[#F4F6FA] sm:max-w-sm text-center sm:text-left"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
