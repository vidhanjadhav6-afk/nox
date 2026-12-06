import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Edit3,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { GoalNote, GoalNoteCategory, UserProfile } from '../types/workout';

interface ProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  goalNotes: GoalNote[];
  onAddGoalNote: (note: Omit<GoalNote, 'id' | 'updatedAt'>) => void;
  onUpdateGoalNote: (id: string, patch: Partial<GoalNote>) => void;
  onDeleteGoalNote: (id: string) => void;
}

const CATEGORIES: GoalNoteCategory[] = [
  'Strength',
  'Consistency',
  'Volume',
  'Cardio',
  'Technique',
];

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({
  open,
  onClose,
  profile,
  onUpdateProfile,
  goalNotes,
  onAddGoalNote,
  onUpdateGoalNote,
  onDeleteGoalNote,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [category, setCategory] = useState<GoalNoteCategory>('Strength');
  const [targetValue, setTargetValue] = useState('');
  const [currentValue, setCurrentValue] = useState('');
  const [unit, setUnit] = useState<string>(profile.weightUnit);
  const [deadline, setDeadline] = useState('');
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setTitle('');
    setNoteBody('');
    setCategory('Strength');
    setTargetValue('');
    setCurrentValue('');
    setUnit(profile.weightUnit);
    setDeadline('');
    setEditingId(null);
    setFormError('');
  };

  const openEdit = (note: GoalNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setNoteBody(note.noteBody);
    setCategory(note.category);
    setTargetValue(note.targetValue !== undefined ? String(note.targetValue) : '');
    setCurrentValue(note.currentValue !== undefined ? String(note.currentValue) : '');
    setUnit(note.unit || profile.weightUnit);
    setDeadline(note.deadline || '');
    setFormError('');
    setShowComposer(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Give your goal note a clear title.');
      return;
    }

    const parsedTarget = targetValue.trim() ? Number(targetValue) : undefined;
    const parsedCurrent = currentValue.trim() ? Number(currentValue) : undefined;

    if (editingId) {
      onUpdateGoalNote(editingId, {
        title: title.trim(),
        noteBody: noteBody.trim(),
        category,
        targetValue: parsedTarget,
        currentValue: parsedCurrent,
        unit: parsedTarget !== undefined ? unit.trim() || profile.weightUnit : undefined,
        deadline: deadline || undefined,
      });
    } else {
      onAddGoalNote({
        title: title.trim(),
        noteBody: noteBody.trim(),
        category,
        targetValue: parsedTarget,
        currentValue: parsedCurrent ?? (parsedTarget !== undefined ? 0 : undefined),
        unit: parsedTarget !== undefined ? unit.trim() || profile.weightUnit : undefined,
        deadline: deadline || undefined,
        completed: false,
      });
    }

    resetForm();
    setShowComposer(false);
  };

  const filteredNotes = goalNotes.filter((n) => {
    if (filter === 'active') return !n.completed;
    if (filter === 'completed') return n.completed;
    return true;
  });

  const adjustProgress = (note: GoalNote, delta: number) => {
    const next = Math.max(0, Number(((note.currentValue || 0) + delta).toFixed(1)));
    const completed = note.targetValue ? next >= note.targetValue : note.completed;
    onUpdateGoalNote(note.id, { currentValue: next, completed });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-start">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            role="dialog"
            aria-label="Profile and Goal Notes"
            className="relative z-10 w-full sm:max-w-[460px] max-h-[92dvh] sm:max-h-full sm:h-full oneui-sheet rounded-t-[30px] sm:rounded-t-none sm:rounded-r-[28px] flex flex-col overflow-hidden pb-safe"
          >
            {/* Mobile One UI Sheet Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
                  Profile &amp; Goal Notes
                </h2>
                <p className="text-xs text-[#929CB0] mt-0.5">
                  Write personal goals, track progress &amp; guide Nox AI
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Profile"
                className="min-h-[44px] min-w-[44px] rounded-[16px] flex items-center justify-center text-[#929CB0] hover:text-white hover:bg-white/[0.06] active:scale-[0.95] transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scroll-touch px-5 sm:px-6 py-5 space-y-7">
              {/* Athlete Identity Section */}
              <section aria-label="Athlete Profile" className="space-y-4">
                <h3 className="text-sm font-semibold text-[#D6DCE8]">Athlete Profile</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#929CB0]">Display Name</span>
                    <input
                      type="text"
                      value={profile.displayName}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, displayName: e.target.value })
                      }
                      placeholder="Your name"
                      className="w-full h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-xs text-[#929CB0]">Weight Unit</span>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-[16px] bg-white/[0.04] border border-white/[0.08] h-11">
                      {(['kg', 'lb'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onUpdateProfile({ ...profile, weightUnit: u })}
                          className={`rounded-[12px] text-xs font-semibold transition-colors ${
                            profile.weightUnit === u
                              ? 'bg-[#3B82F6] text-white'
                              : 'text-[#929CB0] hover:text-white'
                          }`}
                        >
                          {u.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block sm:col-span-2 space-y-1.5">
                    <span className="text-xs text-[#929CB0]">Training Focus</span>
                    <input
                      type="text"
                      value={profile.trainingFocus}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, trainingFocus: e.target.value })
                      }
                      placeholder="e.g., Personal 4-Day Strength Split"
                      className="w-full h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#929CB0]">Sessions / Wk</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={14}
                      value={profile.weeklySessionTarget}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          weeklySessionTarget: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full h-11 px-3.5 rounded-[16px] bg-white/[0.05] border border-white/[0.09] text-base sm:text-sm font-mono tabular-nums text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />
                  </label>
                </div>
              </section>

              <div className="border-t border-white/[0.07]" />

              {/* Goal Notes & Tracker Section */}
              <section aria-label="Goal Notes and Tracker" className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F4F6FA]">
                      Goal Notes &amp; Tracker
                    </h3>
                    <p className="text-xs text-[#929CB0]">
                      {goalNotes.filter((g) => !g.completed).length} active ·{' '}
                      {goalNotes.filter((g) => g.completed).length} achieved
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (showComposer) {
                        resetForm();
                        setShowComposer(false);
                      } else {
                        resetForm();
                        setShowComposer(true);
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-[16px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    {showComposer ? 'Cancel' : 'New Goal Note'}
                  </button>
                </div>

                {/* Filter Tabs */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-[18px] bg-white/[0.04] border border-white/[0.07]">
                  {(['all', 'active', 'completed'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`min-h-[36px] rounded-[14px] text-xs font-medium capitalize transition-colors ${
                        filter === tab
                          ? 'bg-white/[0.12] text-white'
                          : 'text-[#929CB0] hover:text-white'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Inline Composer */}
                {showComposer && (
                  <form
                    onSubmit={handleSubmit}
                    className="p-4 rounded-[22px] bg-white/[0.04] border border-white/[0.1] space-y-3"
                  >
                    <div className="text-xs font-semibold text-[#93C5FD]">
                      {editingId ? 'Edit Goal Note' : 'Write a New Goal Note'}
                    </div>

                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Goal title (e.g., Hit 100 kg Bench Press)"
                      className="w-full h-11 px-3.5 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                    />

                    <textarea
                      rows={3}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Write your notes, cues, strategy, or reminders..."
                      className="w-full p-3.5 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] resize-none focus:outline-none focus:border-[#60A5FA]"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as GoalNoteCategory)}
                        className="h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs font-mono text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={currentValue}
                        onChange={(e) => setCurrentValue(e.target.value)}
                        placeholder="Current"
                        className="h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs font-mono text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={targetValue}
                        onChange={(e) => setTargetValue(e.target.value)}
                        placeholder="Target"
                        className="h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs font-mono text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                      <input
                        type="text"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        placeholder="Unit (kg, km)"
                        className="h-11 sm:h-10 px-3 rounded-[14px] bg-[#0B0E16] border border-white/[0.1] text-base sm:text-xs text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
                      />
                    </div>

                    {formError && (
                      <p className="text-xs text-[#FCA5A5]">{formError}</p>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[46px] rounded-[16px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] text-white text-sm font-semibold transition-all"
                    >
                      {editingId ? 'Save Changes' : 'Save Goal Note'}
                    </button>
                  </form>
                )}

                {/* Goal Notes List */}
                {filteredNotes.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="text-sm text-[#D6DCE8]">No goal notes in this view yet.</p>
                    <p className="text-xs text-[#929CB0]">
                      Add a note to track a lift target, habit, or technique cue.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.07]">
                    {filteredNotes.map((note) => {
                      const hasTarget = note.targetValue !== undefined && note.targetValue > 0;
                      const pct = hasTarget
                        ? Math.min(
                            100,
                            Math.round(((note.currentValue || 0) / (note.targetValue || 1)) * 100)
                          )
                        : note.completed
                        ? 100
                        : 0;

                      return (
                        <div key={note.id} className="py-4 first:pt-1 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateGoalNote(note.id, { completed: !note.completed })
                              }
                              aria-label={
                                note.completed ? 'Mark goal incomplete' : 'Mark goal achieved'
                              }
                              className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                note.completed
                                  ? 'bg-[#22C55E] border-[#22C55E] text-[#07080B]'
                                  : 'border-white/25 hover:border-[#60A5FA]'
                              }`}
                            >
                              {note.completed && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <div
                                className={`text-sm font-semibold leading-snug ${
                                  note.completed ? 'line-through text-[#929CB0]' : 'text-[#F4F6FA]'
                                }`}
                              >
                                {note.title}
                              </div>
                              <div className="text-xs text-[#929CB0] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{note.category}</span>
                                {note.deadline && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      Due {note.deadline}
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    note.completed ? 'text-[#4ADE80]' : 'text-[#93C5FD]'
                                  }
                                >
                                  {note.completed ? 'Achieved' : 'In Progress'}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEdit(note)}
                                aria-label="Edit note"
                                className="min-w-[40px] min-h-[40px] rounded-[12px] flex items-center justify-center text-[#929CB0] hover:text-white hover:bg-white/[0.06]"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteGoalNote(note.id)}
                                aria-label="Delete note"
                                className="min-w-[40px] min-h-[40px] rounded-[12px] flex items-center justify-center text-[#929CB0] hover:text-[#FCA5A5] hover:bg-white/[0.06]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {note.noteBody && (
                            <p className="text-xs leading-relaxed text-[#BAC4D6] pl-9">
                              {note.noteBody}
                            </p>
                          )}

                          {hasTarget && (
                            <div className="pl-9 space-y-2">
                              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                                <span className="text-[#D6DCE8]">
                                  {note.currentValue || 0} / {note.targetValue} {note.unit || ''}
                                </span>
                                <span className="text-[#93C5FD]">{pct}%</span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-200 ${
                                    note.completed ? 'bg-[#22C55E]' : 'bg-[#3B82F6]'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => adjustProgress(note, -1)}
                                  aria-label="Decrease progress"
                                  className="min-h-[40px] px-3 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.96] text-[#D6DCE8] flex items-center gap-1 text-xs font-mono transition-all"
                                >
                                  <Minus className="w-3.5 h-3.5" /> 1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => adjustProgress(note, 1)}
                                  aria-label="Increase progress"
                                  className="min-h-[40px] px-3 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.96] text-[#D6DCE8] flex items-center gap-1 text-xs font-mono transition-all"
                                >
                                  <Plus className="w-3.5 h-3.5" /> 1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => adjustProgress(note, 2.5)}
                                  aria-label="Increase progress by 2.5"
                                  className="min-h-[40px] px-3 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.96] text-[#D6DCE8] flex items-center gap-1 text-xs font-mono transition-all"
                                >
                                  <Plus className="w-3.5 h-3.5" /> 2.5
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
