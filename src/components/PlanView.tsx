import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  Download,
  Edit3,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  MUSCLE_GROUPS,
  MuscleGroup,
  PlanExercise,
  TrackingType,
  WEEKDAY_LABELS,
  WorkoutSplit,
} from '../types/workout';
import { NOX_PROGRAMME_GUIDE } from '../data/starterData';

interface PlanViewProps {
  splits: WorkoutSplit[];
  onAddSplit: (split: Omit<WorkoutSplit, 'id'>) => void;
  onUpdateSplit: (id: string, split: Omit<WorkoutSplit, 'id'>) => void;
  onDeleteSplit: (id: string) => void;
  onStartLogSession: (splitId: string) => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  splits,
  onAddSplit,
  onUpdateSplit,
  onDeleteSplit,
  onStartLogSession,
}) => {
  const [guideOpen, setGuideOpen] = useState(false);
  const [expandedExId, setExpandedExId] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [focus, setFocus] = useState('');
  const [scheduledDays, setScheduledDays] = useState<number[]>([1, 4]);
  const [exercises, setExercises] = useState<PlanExercise[]>([]);
  const [formError, setFormError] = useState('');

  const openNewSplit = () => {
    setEditingId(null);
    setName('');
    setFocus('');
    setScheduledDays([1, 4]);
    setExercises([
      {
        id: `ex-${Date.now()}`,
        name: '',
        muscleGroup: 'Chest',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '8-10',
      },
    ]);
    setFormError('');
    setEditorOpen(true);
  };

  const openEditSplit = (sp: WorkoutSplit) => {
    setEditingId(sp.id);
    setName(sp.name);
    setFocus(sp.focus);
    setScheduledDays([...sp.scheduledDays]);
    setExercises(sp.exercises.map((e) => ({ ...e })));
    setFormError('');
    setEditorOpen(true);
  };

  const toggleDay = (d: number) => {
    setScheduledDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort()
    );
  };

  const addExerciseRow = () => {
    setExercises((prev) => [
      ...prev,
      {
        id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: '',
        muscleGroup: 'Back',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '8-12',
      },
    ]);
  };

  const updateExercise = (idx: number, patch: Partial<PlanExercise>) => {
    setExercises((prev) =>
      prev.map((e, i) => (i === idx ? { ...e, ...patch } : e))
    );
  };

  const removeExercise = (idx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveExercise = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= exercises.length) return;
    setExercises((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Give your workout split a name.');
      return;
    }
    const validExercises = exercises.filter((ex) => ex.name.trim().length > 0);
    if (validExercises.length === 0) {
      setFormError('Add at least one named exercise to this split.');
      return;
    }

    const payload: Omit<WorkoutSplit, 'id'> = {
      name: name.trim(),
      focus: focus.trim() || 'Personal workout routine',
      scheduledDays,
      exercises: validExercises.map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        targetSets: Math.max(1, Number(ex.targetSets) || 3),
        targetReps: ex.targetReps.trim() || '8-10',
      })),
    };

    if (editingId) {
      onUpdateSplit(editingId, payload);
    } else {
      onAddSplit(payload);
    }
    setEditorOpen(false);
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#93C5FD]">
            {NOX_PROGRAMME_GUIDE.subtitle}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F6FA]">
            {NOX_PROGRAMME_GUIDE.title}
          </h1>
          <p className="text-sm text-[#929CB0]">
            Tap any exercise to view its step-by-step instructions, cue, and form checkpoints—or
            customize any split.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto shrink-0">
          <a
            href={NOX_PROGRAMME_GUIDE.pdfUrl}
            download="NOX_How_To_Train.pdf"
            className="min-h-[46px] px-4 rounded-[18px] bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] border border-white/[0.1] text-xs font-semibold text-[#E2E8F0] flex items-center justify-center gap-2 whitespace-nowrap transition-all"
          >
            <Download className="w-4 h-4 text-[#93C5FD]" />
            Original PDF
          </a>

          <button
            type="button"
            onClick={openNewSplit}
            className="min-h-[46px] px-5 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Split
          </button>
        </div>
      </section>

      {/* Collapsible Programme Rules, Progression & Fuel Guide */}
      <section className="oneui-glass rounded-[28px] overflow-hidden">
        <button
          type="button"
          onClick={() => setGuideOpen((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-[14px] bg-[#3B82F6]/18 border border-[#60A5FA]/30 flex items-center justify-center text-[#93C5FD] shrink-0">
              <BookOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#F4F6FA]">
                Training Rules, Progression &amp; Fuel Guide
              </h2>
              <p className="text-xs text-[#929CB0] truncate">
                Leave 2–3 reps in reserve · 75 g daily protein · 7–9 hrs sleep · Sunday full recovery
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-[#929CB0] transition-transform duration-150 shrink-0 ${
              guideOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {guideOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-white/[0.07] grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#F4F6FA]">Before You Start</h3>
              <ul className="space-y-1.5 text-[#BAC4D6] leading-relaxed">
                {NOX_PROGRAMME_GUIDE.beforeYouStart.map((rule, i) => (
                  <li key={i}>• {rule}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">Progression Rule</h3>
                <p className="text-[#BAC4D6] leading-relaxed">
                  {NOX_PROGRAMME_GUIDE.progressionRule}
                </p>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">Your Week</h3>
                <div className="space-y-1 font-mono tabular-nums text-[#BAC4D6]">
                  {NOX_PROGRAMME_GUIDE.weeklyOverview.map((row) => (
                    <div key={row.day} className="flex items-center justify-between gap-2">
                      <span>
                        <span className="text-[#93C5FD]">{row.day}</span> · {row.session}
                      </span>
                      <span className="text-[#929CB0]">{row.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#F4F6FA]">
                  Fuel &amp; Recover — Eat to Grow
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {NOX_PROGRAMME_GUIDE.fuelTargets.map((ft) => (
                    <div key={ft.label}>
                      <div className="text-[#929CB0]">{ft.label}</div>
                      <div className="font-mono tabular-nums text-sm font-semibold text-[#F4F6FA] mt-0.5">
                        {ft.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                <h4 className="font-semibold text-[#D6DCE8]">Affordable Food Priorities</h4>
                <p className="text-[#BAC4D6] leading-relaxed">
                  {NOX_PROGRAMME_GUIDE.foodPriorities.join(' · ')}
                </p>
                <p className="text-[#929CB0] leading-relaxed pt-1">
                  {NOX_PROGRAMME_GUIDE.fuelNote}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {splits.length === 0 ? (
        <div className="oneui-glass rounded-[28px] p-10 text-center space-y-4">
          <p className="text-sm text-[#D6DCE8]">Your personal workout plan is empty.</p>
          <button
            type="button"
            onClick={openNewSplit}
            className="min-h-[44px] px-6 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold"
          >
            Create First Workout Split
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {splits.map((split) => {
            const daysText =
              split.scheduledDays.length > 0
                ? split.scheduledDays.map((d) => WEEKDAY_LABELS[d]).join(' · ')
                : 'Flexible schedule';

            return (
              <div
                key={split.id}
                className="oneui-glass rounded-[28px] p-5 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs text-[#93C5FD]">
                        {daysText}
                        {split.durationLabel ? ` · ${split.durationLabel}` : ''}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                        {split.name}
                      </h2>
                      <p className="text-xs text-[#929CB0]">{split.focus}</p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditSplit(split)}
                        aria-label={`Edit ${split.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-[14px] hover:bg-white/[0.08] active:scale-[0.95] text-[#929CB0] hover:text-white flex items-center justify-center transition-all"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSplit(split.id)}
                        aria-label={`Delete ${split.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-[14px] hover:bg-white/[0.08] active:scale-[0.95] text-[#929CB0] hover:text-[#FCA5A5] flex items-center justify-center transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-white/[0.07]">
                    {split.exercises.map((ex, idx) => {
                      const isOpen = expandedExId === ex.id;
                      const hasGuide = Boolean(ex.steps?.length || ex.cue || ex.avoid || ex.notes);
                      return (
                        <div key={ex.id} className="py-1.5 space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              hasGuide && setExpandedExId(isOpen ? null : ex.id)
                            }
                            className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left text-sm active:opacity-80"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[#F4F6FA] truncate">
                                {idx + 1}. {ex.name}
                              </div>
                              <div className="text-xs text-[#929CB0] truncate">
                                {ex.muscleGroup}
                                {ex.loadPrescription
                                  ? ` · ${ex.loadPrescription}`
                                  : ` · ${ex.trackingType}`}
                              </div>
                            </div>
                            <div className="font-mono tabular-nums text-xs text-[#D6DCE8] shrink-0">
                              {ex.targetSets} × {ex.targetReps}
                            </div>
                          </button>

                          {isOpen && hasGuide && (
                            <div className="pl-4 pr-1 pb-2 space-y-1.5 text-xs">
                              {ex.steps && ex.steps.length > 0 && (
                                <ol className="list-decimal list-inside space-y-1 text-[#BAC4D6]">
                                  {ex.steps.map((s, si) => (
                                    <li key={si}>{s}</li>
                                  ))}
                                </ol>
                              )}
                              {ex.cue && (
                                <p className="text-[#4ADE80]">
                                  <span className="font-semibold">Cue:</span> {ex.cue}
                                </p>
                              )}
                              {ex.avoid && (
                                <p className="text-[#FCA5A5]">
                                  <span className="font-semibold">Avoid:</span> {ex.avoid}
                                </p>
                              )}
                              {ex.notes && (
                                <p className="text-[#93C5FD]">
                                  <span className="font-semibold">Note:</span> {ex.notes}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#929CB0] font-mono tabular-nums">
                    {split.exercises.length} movements · Sun recovery
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartLogSession(split.id)}
                    className="min-h-[44px] px-4 rounded-[16px] bg-white/[0.08] hover:bg-[#3B82F6] active:scale-[0.97] text-xs font-semibold text-[#F4F6FA] flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Log This Split
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Split Create / Edit Modal */}
      <AnimatePresence>
        {editorOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditorOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.99 }}
              transition={{ duration: 0.18 }}
              role="dialog"
              aria-label={editingId ? 'Edit Personal Split' : 'Create Personal Split'}
              className="relative z-10 w-full max-w-2xl max-h-[94dvh] oneui-sheet rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden"
            >
              {/* Mobile One UI Sheet Handle */}
              <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
                <span className="w-10 h-1.5 rounded-full bg-white/20" />
              </div>

              <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08] flex items-center justify-between shrink-0">
                <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  {editingId ? 'Edit Personal Split' : 'New Personal Workout Split'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Close split editor"
                  className="min-h-[44px] min-w-[44px] rounded-[16px] flex items-center justify-center text-[#929CB0] hover:text-white hover:bg-white/[0.06] active:scale-[0.95] transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto scroll-touch px-5 sm:px-6 py-5 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs text-[#929CB0]">Split Name</span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Push Day A or Full Body"
                        className="w-full h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs text-[#929CB0]">Focus / Goal</span>
                      <input
                        type="text"
                        value={focus}
                        onChange={(e) => setFocus(e.target.value)}
                        placeholder="e.g., Heavy compounds + lateral delts"
                        className="w-full h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs text-[#929CB0]">Scheduled Days</span>
                    <div className="grid grid-cols-7 gap-1.5">
                      {WEEKDAY_LABELS.map((day, idx) => {
                        const active = scheduledDays.includes(idx);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => toggleDay(idx)}
                            className={`min-h-[44px] rounded-[14px] text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#3B82F6] text-white'
                                : 'bg-white/[0.04] border border-white/[0.08] text-[#929CB0] hover:text-white'
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D6DCE8]">
                        Exercises ({exercises.length})
                      </span>
                      <button
                        type="button"
                        onClick={addExerciseRow}
                        className="min-h-[40px] px-3.5 rounded-[14px] bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-[#F4F6FA] flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Exercise
                      </button>
                    </div>

                    <div className="divide-y divide-white/[0.08]">
                      {exercises.map((ex, idx) => (
                        <div key={ex.id} className="py-3.5 space-y-2.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={ex.name}
                              onChange={(e) => updateExercise(idx, { name: e.target.value })}
                              placeholder="Exercise name (e.g., Barbell Bench Press)"
                              className="flex-1 min-w-0 h-11 px-3 rounded-[14px] bg-white/[0.05] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                            />
                            <button
                              type="button"
                              onClick={() => moveExercise(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move up"
                              className="min-w-[40px] min-h-[40px] rounded-[12px] hover:bg-white/[0.08] text-[#929CB0] disabled:opacity-30 flex items-center justify-center shrink-0"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveExercise(idx, 1)}
                              disabled={idx === exercises.length - 1}
                              aria-label="Move down"
                              className="min-w-[40px] min-h-[40px] rounded-[12px] hover:bg-white/[0.08] text-[#929CB0] disabled:opacity-30 flex items-center justify-center shrink-0"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeExercise(idx)}
                              aria-label="Remove exercise"
                              className="min-w-[40px] min-h-[40px] rounded-[12px] hover:bg-white/[0.08] text-[#929CB0] hover:text-[#FCA5A5] flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <select
                              value={ex.muscleGroup}
                              onChange={(e) =>
                                updateExercise(idx, {
                                  muscleGroup: e.target.value as MuscleGroup,
                                })
                              }
                              className="h-11 sm:h-10 px-2.5 rounded-[12px] bg-[#0B0E16] border border-white/[0.09] text-base sm:text-xs text-[#F4F6FA]"
                            >
                              {MUSCLE_GROUPS.map((mg) => (
                                <option key={mg} value={mg}>
                                  {mg}
                                </option>
                              ))}
                            </select>

                            <select
                              value={ex.trackingType}
                              onChange={(e) =>
                                updateExercise(idx, {
                                  trackingType: e.target.value as TrackingType,
                                })
                              }
                              className="h-11 sm:h-10 px-2.5 rounded-[12px] bg-[#0B0E16] border border-white/[0.09] text-base sm:text-xs text-[#F4F6FA]"
                            >
                              <option value="weighted">Weighted</option>
                              <option value="bodyweight">Bodyweight</option>
                              <option value="timed">Timed / Cardio</option>
                            </select>

                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={15}
                              value={ex.targetSets}
                              onChange={(e) =>
                                updateExercise(idx, {
                                  targetSets: Number(e.target.value) || 1,
                                })
                              }
                              placeholder="Sets"
                              className="h-11 sm:h-10 px-2.5 rounded-[12px] bg-[#0B0E16] border border-white/[0.09] text-base sm:text-xs font-mono tabular-nums text-[#F4F6FA]"
                            />

                            <input
                              type="text"
                              value={ex.targetReps}
                              onChange={(e) =>
                                updateExercise(idx, { targetReps: e.target.value })
                              }
                              placeholder="Reps / Time"
                              className="h-11 sm:h-10 px-2.5 rounded-[12px] bg-[#0B0E16] border border-white/[0.09] text-base sm:text-xs font-mono text-[#F4F6FA]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {formError && <p className="text-xs text-[#FCA5A5]">{formError}</p>}
                </div>

                {/* Sticky Mobile Thumb-Zone Save Bar */}
                <div className="px-5 sm:px-6 py-4 pb-safe border-t border-white/[0.08] bg-[#0D1019]/90 backdrop-blur-xl flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="min-h-[48px] px-5 rounded-[18px] bg-white/[0.06] hover:bg-white/[0.1] active:scale-[0.98] text-sm font-medium text-[#D6DCE8] transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 sm:flex-initial min-h-[48px] px-6 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] text-white text-sm font-semibold transition-all shadow-lg shadow-[#3B82F6]/25"
                  >
                    Save Split
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
