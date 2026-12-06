import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  LoggedExerciseEntry,
  WorkoutSession,
  WorkoutSplit,
} from '../types/workout';
import { getTodayISO } from '../lib/analytics';

interface SessionLoggerModalProps {
  open: boolean;
  onClose: () => void;
  splits: WorkoutSplit[];
  sessions: WorkoutSession[];
  initialSplitId?: string;
  editingSession?: WorkoutSession | null;
  weightUnit: 'kg' | 'lb';
  onSaveSession: (session: Omit<WorkoutSession, 'id' | 'createdAt'>, existingId?: string) => void;
}

function buildEntriesFromSplit(
  split: WorkoutSplit | undefined,
  previousSessions: WorkoutSession[]
): LoggedExerciseEntry[] {
  if (!split) return [];
  const latestOfSplit = [...previousSessions]
    .filter((s) => s.splitId === split.id)
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  return split.exercises.map((ex) => {
    const prevEntry = latestOfSplit?.entries.find(
      (e) => e.exerciseId === ex.id || e.exerciseName === ex.name
    );
    const prevFirstSet = prevEntry?.sets[0];
    const defaultReps = parseInt(ex.targetReps, 10) || 8;
    const count = Math.max(1, ex.targetSets || 3);

    return {
      exerciseId: ex.id,
      exerciseName: ex.name,
      muscleGroup: ex.muscleGroup,
      trackingType: ex.trackingType,
      sets: Array.from({ length: count }, (_, idx) => {
        const prevSet = prevEntry?.sets[idx] || prevFirstSet;
        if (ex.trackingType === 'timed') {
          return {
            id: `set-${ex.id}-${idx}-${Date.now()}`,
            durationMin: prevSet?.durationMin ?? ex.targetDurationMin ?? 20,
            distanceKm: prevSet?.distanceKm ?? 0,
            completed: true,
          };
        }
        if (ex.trackingType === 'bodyweight') {
          return {
            id: `set-${ex.id}-${idx}-${Date.now()}`,
            reps: prevSet?.reps ?? defaultReps,
            completed: true,
          };
        }
        const rx = (ex.loadPrescription || '').toLowerCase();
        const defaultWeight = rx.includes('bottle')
          ? 2
          : rx.includes('backpack') || rx.includes('3–5') || rx.includes('3-5')
          ? 4
          : rx.includes('curl bar')
          ? 7.5
          : rx.includes('empty bar')
          ? 10
          : 10;

        return {
          id: `set-${ex.id}-${idx}-${Date.now()}`,
          weight: prevSet?.weight ?? defaultWeight,
          reps: prevSet?.reps ?? defaultReps,
          completed: true,
        };
      }),
    };
  });
}

export const SessionLoggerModal: React.FC<SessionLoggerModalProps> = ({
  open,
  onClose,
  splits,
  sessions,
  initialSplitId,
  editingSession,
  weightUnit,
  onSaveSession,
}) => {
  const [splitId, setSplitId] = useState(initialSplitId || splits[0]?.id || '');
  const [date, setDate] = useState(getTodayISO());
  const [durationMin, setDurationMin] = useState(50);
  const [rpe, setRpe] = useState(8);
  const [notes, setNotes] = useState('');
  const [entries, setEntries] = useState<LoggedExerciseEntry[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSession) {
      setSplitId(editingSession.splitId);
      setDate(editingSession.date);
      setDurationMin(editingSession.durationMin);
      setRpe(editingSession.rpe);
      setNotes(editingSession.notes);
      setEntries(
        editingSession.entries.map((e) => ({
          ...e,
          sets: e.sets.map((s) => ({ ...s })),
        }))
      );
      return;
    }

    const chosenId = initialSplitId || splits[0]?.id || '';
    const chosenSplit = splits.find((s) => s.id === chosenId) || splits[0];
    setSplitId(chosenSplit?.id || '');
    setDate(getTodayISO());
    setDurationMin(50);
    setRpe(8);
    setNotes('');
    setEntries(buildEntriesFromSplit(chosenSplit, sessions));
  }, [open, initialSplitId, editingSession, splits, sessions]);

  const handleSplitChange = (nextSplitId: string) => {
    setSplitId(nextSplitId);
    const sp = splits.find((s) => s.id === nextSplitId);
    setEntries(buildEntriesFromSplit(sp, sessions));
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weight' | 'reps' | 'durationMin' | 'distanceKm' | 'completed',
    value: number | boolean
  ) => {
    setEntries((prev) =>
      prev.map((entry, i) => {
        if (i !== exIdx) return entry;
        return {
          ...entry,
          sets: entry.sets.map((s, j) => (j === setIdx ? { ...s, [field]: value } : s)),
        };
      })
    );
  };

  const addSet = (exIdx: number) => {
    setEntries((prev) =>
      prev.map((entry, i) => {
        if (i !== exIdx) return entry;
        const last = entry.sets[entry.sets.length - 1];
        return {
          ...entry,
          sets: [
            ...entry.sets,
            {
              id: `set-add-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              weight: last?.weight ?? 40,
              reps: last?.reps ?? 8,
              durationMin: last?.durationMin ?? 15,
              distanceKm: last?.distanceKm ?? 0,
              completed: true,
            },
          ],
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setEntries((prev) =>
      prev.map((entry, i) => {
        if (i !== exIdx) return entry;
        if (entry.sets.length <= 1) return entry;
        return {
          ...entry,
          sets: entry.sets.filter((_, j) => j !== setIdx),
        };
      })
    );
  };

  const summary = useMemo(() => {
    let sets = 0;
    let volume = 0;
    for (const e of entries) {
      for (const s of e.sets) {
        if (!s.completed) continue;
        sets++;
        if (e.trackingType === 'weighted') {
          volume += (s.weight || 0) * (s.reps || 0);
        } else if (e.trackingType === 'bodyweight') {
          volume += (s.reps || 0) * 15;
        }
      }
    }
    return { sets, volume: Math.round(volume) };
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (entries.length === 0) {
      setError('Add at least one exercise to your personal plan before logging a session.');
      return;
    }
    const splitName =
      splits.find((s) => s.id === splitId)?.name ||
      editingSession?.splitName ||
      'Custom Workout';
    onSaveSession(
      {
        date,
        splitId,
        splitName,
        durationMin: Math.max(5, Number(durationMin) || 30),
        rpe,
        notes: notes.trim(),
        entries,
      },
      editingSession?.id
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.99 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-label="Log Workout Session"
            className="relative z-10 w-full max-w-2xl max-h-[94dvh] sm:max-h-[90vh] oneui-sheet rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  {editingSession ? 'Edit Logged Session' : 'Log Workout Session'}
                </h2>
                <p className="text-xs text-[#929CB0] mt-0.5 font-mono tabular-nums">
                  {summary.sets} working sets · {summary.volume.toLocaleString()} {weightUnit} volume
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close session logger"
                className="min-h-[44px] min-w-[44px] rounded-[16px] flex items-center justify-center text-[#929CB0] hover:text-white hover:bg-white/[0.06] active:scale-[0.95]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto scroll-touch px-5 sm:px-6 py-5 space-y-6">
                {/* Session Meta */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 space-y-1">
                    <span className="text-xs text-[#929CB0]">Personal Plan Split</span>
                    <select
                      value={splitId}
                      onChange={(e) => handleSplitChange(e.target.value)}
                      className="w-full h-12 sm:h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    >
                      {splits.map((sp) => (
                        <option key={sp.id} value={sp.id} className="bg-[#0D1019]">
                          {sp.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs text-[#929CB0]">Session Date</span>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-12 sm:h-11 px-3 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs text-[#929CB0]">Duration (minutes)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={5}
                      max={240}
                      value={durationMin}
                      onChange={(e) => setDurationMin(Number(e.target.value))}
                      className="w-full h-12 sm:h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-sm font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />
                  </label>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#929CB0]">Session Intensity (RPE)</span>
                      <span className="font-mono tabular-nums text-[#93C5FD] font-semibold">
                        {rpe} / 10
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={10}
                      step={0.5}
                      value={rpe}
                      onChange={(e) => setRpe(Number(e.target.value))}
                      className="w-full h-12 sm:h-11 accent-[#3B82F6] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Exercises & Sets */}
                <div className="divide-y divide-white/[0.08]">
                  {entries.map((entry, exIdx) => {
                    const planEx = splits
                      .find((sp) => sp.id === splitId)
                      ?.exercises.find(
                        (e) => e.id === entry.exerciseId || e.name === entry.exerciseName
                      );
                    return (
                      <div key={`${entry.exerciseId}-${exIdx}`} className="py-5 first:pt-1 space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <h3 className="text-sm font-semibold text-[#F4F6FA]">
                              {entry.exerciseName}
                            </h3>
                            <p className="text-xs text-[#929CB0]">
                              {entry.muscleGroup}
                              {planEx?.loadPrescription
                                ? ` · ${planEx.loadPrescription}`
                                : ` · ${entry.trackingType}`}
                              {planEx?.targetReps
                                ? ` · Target ${planEx.targetSets}×${planEx.targetReps}`
                                : ''}
                            </p>
                            {planEx?.cue && (
                              <p className="text-xs text-[#4ADE80]">Cue: {planEx.cue}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => addSet(exIdx)}
                            className="min-h-[40px] px-3.5 rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.96] text-xs font-medium text-[#D6DCE8] flex items-center gap-1 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Set
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {entry.sets.map((s, setIdx) => (
                            <div
                              key={s.id}
                              className="flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs"
                            >
                              <span className="w-11 font-mono tabular-nums text-[#929CB0] shrink-0">
                                S{setIdx + 1}
                              </span>

                              {entry.trackingType === 'weighted' && (
                                <div className="flex-1 grid grid-cols-2 gap-2 min-w-[170px]">
                                  <label className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      step="0.5"
                                      min={0}
                                      value={s.weight ?? 0}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'weight',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full h-11 px-2.5 rounded-[14px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                                    />
                                    <span className="text-[#929CB0] shrink-0">{weightUnit}</span>
                                  </label>
                                  <label className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      min={0}
                                      value={s.reps ?? 0}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'reps',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full h-11 px-2.5 rounded-[14px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                                    />
                                    <span className="text-[#929CB0] shrink-0">reps</span>
                                  </label>
                                </div>
                              )}

                              {entry.trackingType === 'bodyweight' && (
                                <label className="flex-1 flex items-center gap-1.5 min-w-[140px]">
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    value={s.reps ?? 0}
                                    onChange={(e) =>
                                      updateSetField(
                                        exIdx,
                                        setIdx,
                                        'reps',
                                        Number(e.target.value)
                                      )
                                    }
                                    className="w-full h-11 px-3 rounded-[14px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                                  />
                                  <span className="text-[#929CB0] shrink-0">reps</span>
                                </label>
                              )}

                              {entry.trackingType === 'timed' && (
                                <div className="flex-1 grid grid-cols-2 gap-2 min-w-[170px]">
                                  <label className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      step="0.25"
                                      min={0}
                                      value={s.durationMin ?? 0}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'durationMin',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full h-11 px-2.5 rounded-[14px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                                    />
                                    <span className="text-[#929CB0] shrink-0">min</span>
                                  </label>
                                  <label className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      inputMode="decimal"
                                      step="0.1"
                                      min={0}
                                      value={s.distanceKm ?? 0}
                                      onChange={(e) =>
                                        updateSetField(
                                          exIdx,
                                          setIdx,
                                          'distanceKm',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full h-11 px-2.5 rounded-[14px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                                    />
                                    <span className="text-[#929CB0] shrink-0">km</span>
                                  </label>
                                </div>
                              )}

                              <div className="flex items-center justify-end gap-1.5 shrink-0 ml-auto">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSetField(exIdx, setIdx, 'completed', !s.completed)
                                  }
                                  aria-label={s.completed ? 'Mark set incomplete' : 'Mark set done'}
                                  className={`min-w-[44px] min-h-[44px] rounded-[14px] flex items-center justify-center active:scale-[0.95] transition-all ${
                                    s.completed
                                      ? 'bg-[#22C55E]/20 text-[#4ADE80] border border-[#22C55E]/40'
                                      : 'bg-white/[0.05] text-[#929CB0] border border-white/[0.08]'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                {entry.sets.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeSet(exIdx, setIdx)}
                                    aria-label="Remove set"
                                    className="min-w-[40px] min-h-[44px] rounded-[12px] flex items-center justify-center text-[#929CB0] hover:text-[#FCA5A5]"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Notes */}
                <label className="block space-y-1.5">
                  <span className="text-xs text-[#929CB0]">Session Notes (read by Nox AI)</span>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="How did bar speed, fatigue, joints, or balance feel?"
                    className="w-full p-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-sm text-[#F4F6FA] resize-none focus:outline-none focus:border-[#60A5FA]"
                  />
                </label>

                {error && <p className="text-xs text-[#FCA5A5]">{error}</p>}
              </div>

              {/* Sticky Thumb-Zone Footer */}
              <div
                style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
                className="px-5 sm:px-6 pt-3 border-t border-white/[0.08] bg-[#0B0E16]/95 backdrop-blur-xl flex items-center gap-3 shrink-0"
              >
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-5 rounded-[18px] bg-white/[0.06] hover:bg-white/[0.1] text-sm font-medium text-[#D6DCE8] active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] px-6 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold active:scale-[0.98] transition-all"
                >
                  {editingSession ? 'Update Session' : 'Save Workout Session'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
