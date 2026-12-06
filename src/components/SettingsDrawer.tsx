import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BellRing,
  Calendar,
  Download,
  Play,
  Plus,
  RotateCcw,
  Smartphone,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  CustomSoundMeta,
  WEEKDAY_LABELS,
  WorkoutAlarm,
  WorkoutSplit,
} from '../types/workout';
import {
  BUILT_IN_SOUNDS,
  alarmSoundEngine,
  deleteCustomSoundBlob,
  saveCustomSoundFile,
} from '../lib/audioEngine';
import { generateAlarmICS } from '../lib/analytics';
import { usePWAInstall } from '../hooks/usePWA';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  alarms: WorkoutAlarm[];
  splits: WorkoutSplit[];
  defaultSoundId: string;
  customSounds: CustomSoundMeta[];
  onSetDefaultSound: (soundId: string) => void;
  onAddCustomSound: (sound: CustomSoundMeta) => void;
  onDeleteCustomSound: (id: string) => void;
  onAddAlarm: (alarm: Omit<WorkoutAlarm, 'id'>) => void;
  onUpdateAlarm: (id: string, patch: Partial<WorkoutAlarm>) => void;
  onDeleteAlarm: (id: string) => void;
  onTestRingAlarm: (alarm: WorkoutAlarm) => void;
  pushState: {
    pushSupported: boolean;
    permission: NotificationPermission;
    isSubscribed: boolean;
    isSyncing: boolean;
    pushError: string | null;
    enableBackgroundPush: () => Promise<boolean>;
    disableBackgroundPush: () => Promise<void>;
    sendTestPush: (soundId: string) => Promise<{ ok: boolean; error?: string }>;
  };
  isSampleData: boolean;
  onClearSampleData: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onNotifyToast: (msg: string) => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  onClose,
  alarms,
  splits,
  defaultSoundId,
  customSounds,
  onSetDefaultSound,
  onAddCustomSound,
  onDeleteCustomSound,
  onAddAlarm,
  onUpdateAlarm,
  onDeleteAlarm,
  onTestRingAlarm,
  pushState,
  isSampleData,
  onClearSampleData,
  onExportBackup,
  onImportBackup,
  onNotifyToast,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const [playingSoundId, setPlayingSoundId] = useState<string | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showAlarmForm, setShowAlarmForm] = useState(false);

  const [alarmLabel, setAlarmLabel] = useState('Workout Session');
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmDays, setAlarmDays] = useState<number[]>([1, 3, 5]);
  const [alarmSoundId, setAlarmSoundId] = useState(defaultSoundId);
  const [alarmSplitId, setAlarmSplitId] = useState(splits[0]?.id || '');
  const [alarmSnooze, setAlarmSnooze] = useState(10);

  const audioFileRef = useRef<HTMLInputElement>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);

  const allSounds = [
    ...BUILT_IN_SOUNDS.map((s) => ({
      id: s.id,
      name: s.name,
      sub: s.description,
      isCustom: false,
    })),
    ...customSounds.map((s) => ({
      id: s.id,
      name: s.name,
      sub: `Custom audio · ${s.durationSec ? `${s.durationSec}s` : 'Imported'} · ${Math.max(
        1,
        Math.round(s.sizeBytes / 1024)
      )} KB`,
      isCustom: true,
    })),
  ];

  const getSoundLabel = (soundId: string) =>
    allSounds.find((s) => s.id === soundId)?.name || 'One UI Horizon';

  const handleTogglePreview = async (soundId: string) => {
    if (playingSoundId === soundId) {
      alarmSoundEngine.stop();
      setPlayingSoundId(null);
      return;
    }
    setPlayingSoundId(soundId);
    await alarmSoundEngine.play(soundId, false);
    window.setTimeout(() => {
      setPlayingSoundId((curr) => (curr === soundId ? null : curr));
    }, 3500);
  };

  const handleAudioImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)) {
      setUploadError('Please select a valid audio file (.mp3, .wav, .ogg, .m4a).');
      return;
    }
    setUploadError(null);
    setUploadingAudio(true);
    try {
      const meta = await saveCustomSoundFile(file);
      onAddCustomSound(meta);
      onSetDefaultSound(meta.id);
      setAlarmSoundId(meta.id);
      onNotifyToast(`Imported "${meta.name}" as your alarm sound.`);
    } catch {
      setUploadError('Failed to import audio file into local browser storage.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleRemoveCustomSound = async (id: string) => {
    if (playingSoundId === id) {
      alarmSoundEngine.stop();
      setPlayingSoundId(null);
    }
    await deleteCustomSoundBlob(id);
    onDeleteCustomSound(id);
  };

  const toggleDay = (d: number) => {
    setAlarmDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    onAddAlarm({
      label: alarmLabel.trim() || 'Workout Alarm',
      time: alarmTime || '07:00',
      daysOfWeek: alarmDays,
      enabled: true,
      soundId: alarmSoundId || defaultSoundId,
      splitId: alarmSplitId || undefined,
      snoozeMin: alarmSnooze,
    });
    setShowAlarmForm(false);
    onNotifyToast(`Alarm scheduled for ${alarmTime}.`);
  };

  const handleDownloadICS = () => {
    const ics = generateAlarmICS(alarms, splits);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'noxform-workout-alarms.ics';
    a.click();
    URL.revokeObjectURL(url);
    onNotifyToast('Exported calendar alarm file (.ics).');
  };

  const handleSendTestPush = async () => {
    const result = await pushState.sendTestPush(defaultSoundId);
    if (result.ok) {
      onNotifyToast('Background test notification sent.');
    } else {
      onNotifyToast(result.error || 'Could not send test push.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              alarmSoundEngine.stop();
              setPlayingSoundId(null);
              onClose();
            }}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            role="dialog"
            aria-label="Settings, Workout Alarms, and Notification Sounds"
            className="relative z-10 w-full sm:max-w-[490px] max-h-[92dvh] sm:max-h-full sm:h-full oneui-sheet rounded-t-[30px] sm:rounded-t-none sm:rounded-l-[28px] flex flex-col overflow-hidden pb-safe"
          >
            {/* Mobile One UI Sheet Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  Settings &amp; Alarms
                </h2>
                <p className="text-xs text-[#929CB0] mt-0.5">
                  Workout alarms, custom sounds &amp; closed-app push delivery
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  alarmSoundEngine.stop();
                  setPlayingSoundId(null);
                  onClose();
                }}
                aria-label="Close Settings"
                className="min-h-[44px] min-w-[44px] rounded-[16px] flex items-center justify-center text-[#929CB0] hover:text-white hover:bg-white/[0.06] active:scale-[0.95] transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scroll-touch px-5 sm:px-6 py-5 space-y-8">
              {/* Section 1: Workout Alarms */}
              <section aria-label="Workout Alarms" className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F4F6FA]">Workout Alarms</h3>
                    <p className="text-xs text-[#929CB0]">
                      {alarms.filter((a) => a.enabled).length} active · triggers in-app &amp; via
                      background push
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAlarmSoundId(defaultSoundId);
                      setShowAlarmForm((v) => !v);
                    }}
                    className="min-h-[40px] px-4 rounded-[16px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    {showAlarmForm ? 'Cancel' : 'Add Alarm'}
                  </button>
                </div>

                {showAlarmForm && (
                  <form
                    onSubmit={handleCreateAlarm}
                    className="p-4 rounded-[22px] bg-white/[0.04] border border-white/[0.1] space-y-3.5"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-xs text-[#929CB0]">Alarm Time</span>
                        <input
                          type="time"
                          required
                          value={alarmTime}
                          onChange={(e) => setAlarmTime(e.target.value)}
                          className="w-full h-11 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs text-[#929CB0]">Snooze (min)</span>
                        <select
                          value={alarmSnooze}
                          onChange={(e) => setAlarmSnooze(Number(e.target.value))}
                          className="w-full h-11 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                        >
                          <option value={5}>5 minutes</option>
                          <option value={10}>10 minutes</option>
                          <option value={15}>15 minutes</option>
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs text-[#929CB0]">Alarm Label</span>
                      <input
                        type="text"
                        value={alarmLabel}
                        onChange={(e) => setAlarmLabel(e.target.value)}
                        placeholder="e.g., Morning Upper Push"
                        className="w-full h-11 px-3.5 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <span className="text-xs text-[#929CB0]">Repeat Days (empty = every day)</span>
                      <div className="grid grid-cols-7 gap-1">
                        {WEEKDAY_LABELS.map((day, idx) => {
                          const selected = alarmDays.includes(idx);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => toggleDay(idx)}
                              className={`min-h-[44px] rounded-[12px] text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-[#3B82F6] text-white'
                                  : 'bg-[#0B0E16] text-[#929CB0] border border-white/[0.08] hover:text-white'
                              }`}
                            >
                              {day[0]}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-xs text-[#929CB0]">Alarm Sound</span>
                        <select
                          value={alarmSoundId}
                          onChange={(e) => setAlarmSoundId(e.target.value)}
                          className="w-full h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                        >
                          {allSounds.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-xs text-[#929CB0]">Linked Personal Split</span>
                        <select
                          value={alarmSplitId}
                          onChange={(e) => setAlarmSplitId(e.target.value)}
                          className="w-full h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                        >
                          <option value="">Any workout</option>
                          {splits.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              {sp.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[46px] rounded-[16px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] text-white text-sm font-semibold transition-all"
                    >
                      Save Alarm
                    </button>
                  </form>
                )}

                {alarms.length === 0 ? (
                  <p className="text-xs text-[#929CB0] py-3">
                    No workout alarms set yet. Add one above to stay on schedule.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.07]">
                    {alarms.map((alarm) => {
                      const daysText =
                        alarm.daysOfWeek.length === 0
                          ? 'Every day'
                          : alarm.daysOfWeek.map((d) => WEEKDAY_LABELS[d]).join(' · ');
                      const linkedSplit = splits.find((s) => s.id === alarm.splitId)?.name;

                      return (
                        <div key={alarm.id} className="py-3.5 first:pt-0 space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="font-mono tabular-nums text-2xl font-semibold text-[#F4F6FA] leading-none">
                                {alarm.time}
                              </div>
                              <div className="text-xs text-[#D6DCE8] mt-1 font-medium">
                                {alarm.label}
                              </div>
                              <div className="text-xs text-[#929CB0] mt-0.5">
                                {daysText}
                                {linkedSplit ? ` · ${linkedSplit}` : ''}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onTestRingAlarm(alarm)}
                                title="Test Ring Now"
                                className="min-h-[42px] px-3.5 rounded-[12px] bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.96] text-xs font-medium text-[#D6DCE8] transition-all whitespace-nowrap"
                              >
                                Test
                              </button>

                              {/* One UI Toggle Switch */}
                              <button
                                type="button"
                                role="switch"
                                aria-checked={alarm.enabled}
                                aria-label={`Toggle ${alarm.label}`}
                                onClick={() =>
                                  onUpdateAlarm(alarm.id, { enabled: !alarm.enabled })
                                }
                                className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                                  alarm.enabled ? 'bg-[#3B82F6] justify-end' : 'bg-white/[0.14] justify-start'
                                }`}
                              >
                                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs text-[#929CB0]">
                            <label className="flex items-center gap-2 min-w-0">
                              <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#60A5FA]" />
                              <select
                                value={alarm.soundId}
                                onChange={(e) =>
                                  onUpdateAlarm(alarm.id, { soundId: e.target.value })
                                }
                                className="bg-transparent text-xs text-[#BAC4D6] focus:outline-none truncate max-w-[200px]"
                              >
                                {allSounds.map((s) => (
                                  <option key={s.id} value={s.id} className="bg-[#0E121C]">
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <button
                              type="button"
                              onClick={() => onDeleteAlarm(alarm.id)}
                              aria-label={`Delete ${alarm.label}`}
                              className="min-h-[40px] px-2.5 rounded-[10px] text-[#929CB0] hover:text-[#FCA5A5] hover:bg-white/[0.06] flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="border-t border-white/[0.07]" />

              {/* Section 2: Alarm Sound & Custom Audio Import */}
              <section aria-label="Alarm Sounds and Custom Audio Import" className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F4F6FA]">
                      Alarm &amp; Notification Sound
                    </h3>
                    <p className="text-xs text-[#929CB0]">
                      Active default: {getSoundLabel(defaultSoundId)}
                    </p>
                  </div>

                  <input
                    ref={audioFileRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.ogg,.m4a"
                    onChange={handleAudioImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingAudio}
                    onClick={() => audioFileRef.current?.click()}
                    className="min-h-[40px] px-3.5 rounded-[16px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-[#F4F6FA] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#60A5FA]" />
                    {uploadingAudio ? 'Importing...' : 'Import Sound'}
                  </button>
                </div>

                {uploadError && (
                  <p className="text-xs text-[#FCA5A5]">{uploadError}</p>
                )}

                <div className="divide-y divide-white/[0.06]">
                  {allSounds.map((sound) => {
                    const selected = defaultSoundId === sound.id;
                    const isPlaying = playingSoundId === sound.id;
                    return (
                      <div
                        key={sound.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => onSetDefaultSound(sound.id)}
                          className="flex items-center gap-3 text-left min-w-0 flex-1"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                              selected ? 'border-[#60A5FA]' : 'border-white/25'
                            }`}
                          >
                            {selected && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#60A5FA]" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#F4F6FA] truncate">
                              {sound.name}
                            </div>
                            <div className="text-xs text-[#929CB0] truncate">{sound.sub}</div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePreview(sound.id)}
                            aria-label={isPlaying ? `Stop ${sound.name}` : `Preview ${sound.name}`}
                            className="min-h-[44px] min-w-[44px] rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.95] flex items-center justify-center text-[#D6DCE8] transition-all"
                          >
                            {isPlaying ? (
                              <Square className="w-4 h-4 fill-current text-[#60A5FA]" />
                            ) : (
                              <Play className="w-4 h-4 fill-current" />
                            )}
                          </button>

                          {sound.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomSound(sound.id)}
                              aria-label={`Remove ${sound.name}`}
                              className="min-h-[44px] min-w-[44px] rounded-[14px] hover:bg-white/[0.08] active:scale-[0.95] flex items-center justify-center text-[#929CB0] hover:text-[#FCA5A5] transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="border-t border-white/[0.07]" />

              {/* Section 3: Closed-App Background Alarms (PWA + Web Push) */}
              <section aria-label="Background and Closed-App Alarm Delivery" className="space-y-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-[#F4F6FA]">
                    Closed-App Alarm Delivery (PWA)
                  </h3>
                  <p className="text-xs text-[#929CB0] mt-1 leading-relaxed">
                    Enable Web Push &amp; install NoxForm as an app so scheduled alarms wake your
                    device notification tray even after closing the browser tab. Tapping the alert
                    opens NoxForm and plays your imported sound.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {pushState.isSubscribed ? (
                    <button
                      type="button"
                      onClick={() => pushState.disableBackgroundPush()}
                      className="min-h-[42px] px-4 rounded-[16px] bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#4ADE80] flex items-center gap-2"
                    >
                      <BellRing className="w-4 h-4" />
                      Background Push Active (Disable)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pushState.enableBackgroundPush()}
                      className="min-h-[42px] px-4 rounded-[16px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2"
                    >
                      <Bell className="w-4 h-4" />
                      Enable Background Alarms
                    </button>
                  )}

                  {pushState.isSubscribed && (
                    <button
                      type="button"
                      onClick={handleSendTestPush}
                      className="min-h-[42px] px-3.5 rounded-[16px] bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#D6DCE8]"
                    >
                      Send Test Push
                    </button>
                  )}
                </div>

                {pushState.pushError && (
                  <p className="text-xs text-[#FCD34D] leading-relaxed">{pushState.pushError}</p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {!isInstalled && isInstallable && (
                    <button
                      type="button"
                      onClick={install}
                      className="min-h-[40px] px-4 rounded-[16px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-[#F4F6FA] flex items-center gap-2"
                    >
                      <Smartphone className="w-4 h-4 text-[#60A5FA]" />
                      Install NoxForm App
                    </button>
                  )}

                  {!isInstalled && isIOS && (
                    <button
                      type="button"
                      onClick={() => setShowIOSGuide((v) => !v)}
                      className="min-h-[40px] px-4 rounded-[16px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold text-[#F4F6FA] flex items-center gap-2"
                    >
                      <Smartphone className="w-4 h-4 text-[#60A5FA]" />
                      Install on iPhone / iPad
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadICS}
                    className="min-h-[40px] px-4 rounded-[16px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-medium text-[#D6DCE8] flex items-center gap-2"
                  >
                    <Calendar className="w-4 h-4 text-[#929CB0]" />
                    Export Calendar Alarms (.ics)
                  </button>
                </div>

                {showIOSGuide && (
                  <div className="p-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-xs text-[#D6DCE8] space-y-1">
                    <p className="font-semibold text-white">Install NoxForm on iOS Safari:</p>
                    <p>1. Tap the Share button in Safari.</p>
                    <p>2. Select Add to Home Screen, then launch NoxForm from your Home Screen to enable Web Push alarms.</p>
                  </div>
                )}
              </section>

              <div className="border-t border-white/[0.07]" />

              {/* Section 4: Local Data Management */}
              <section aria-label="Local Storage and Backup" className="space-y-3">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">Local Data &amp; Backup</h3>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onExportBackup}
                    className="min-h-[40px] px-3.5 rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#D6DCE8] flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export JSON
                  </button>

                  <input
                    ref={backupFileRef}
                    type="file"
                    accept="application/json"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) onImportBackup(f);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => backupFileRef.current?.click()}
                    className="min-h-[40px] px-3.5 rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#D6DCE8] flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import JSON
                  </button>

                  <button
                    type="button"
                    onClick={onClearSampleData}
                    className="min-h-[40px] px-3.5 rounded-[14px] bg-white/[0.05] hover:bg-[#EF4444]/15 text-xs font-medium text-[#FCA5A5] flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {isSampleData ? 'Clear Sample Data' : 'Reset All Logs'}
                  </button>
                </div>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
