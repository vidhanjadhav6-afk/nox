import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BrainCircuit,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  AppTab,
  GoalNote,
  NoxAuditReport,
  UserProfile,
  WEEKDAY_LABELS,
  WorkoutAlarm,
  WorkoutSession,
  WorkoutSplit,
} from '../types/workout';
import {
  computeDashboardKPIs,
  computeSessionVolume,
  computeSessionWorkingSets,
  formatShortDate,
  getTodayISO,
} from '../lib/analytics';

interface TodayViewProps {
  profile: UserProfile;
  splits: WorkoutSplit[];
  sessions: WorkoutSession[];
  goalNotes: GoalNote[];
  alarms: WorkoutAlarm[];
  noxReport: NoxAuditReport | null;
  onStartLogSession: (splitId?: string) => void;
  onEditSession: (session: WorkoutSession) => void;
  onDeleteSession: (id: string) => void;
  onNavigateTab: (tab: AppTab) => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  profile,
  splits,
  sessions,
  goalNotes,
  alarms,
  noxReport,
  onStartLogSession,
  onEditSession,
  onDeleteSession,
  onNavigateTab,
  onOpenProfile,
  onOpenSettings,
}) => {
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);

  // Build 7-day rolling strip ending today
  const dateStrip = useMemo(() => {
    const out: Array<{ iso: string; dow: number; dayNum: number; hasLog: boolean }> = [];
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    const loggedDates = new Set(sessions.map((s) => s.date));

    for (let i = 6; i >= 0; i--) {
      const dt = new Date(base);
      dt.setDate(base.getDate() - i);
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      out.push({
        iso,
        dow: dt.getDay(),
        dayNum: dt.getDate(),
        hasLog: loggedDates.has(iso),
      });
    }
    return out;
  }, [sessions]);

  const selectedDow = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).getDay();
  }, [selectedDate]);

  const scheduledSplit = useMemo(() => {
    return splits.find((sp) => sp.scheduledDays.includes(selectedDow)) || null;
  }, [splits, selectedDow]);

  const [overrideSplitId, setOverrideSplitId] = useState<string>('');
  const [expandedExId, setExpandedExId] = useState<string | null>(null);
  const activeSplit = overrideSplitId
    ? splits.find((s) => s.id === overrideSplitId) || null
    : scheduledSplit;
  const isRecoveryDay = !activeSplit && selectedDow === 0;

  const kpis = useMemo(
    () => computeDashboardKPIs(sessions, goalNotes, profile.weeklySessionTarget),
    [sessions, goalNotes, profile.weeklySessionTarget]
  );

  const recentSessions = useMemo(
    () => [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [sessions]
  );

  const nextAlarm = useMemo(
    () => alarms.find((a) => a.enabled) || alarms[0] || null,
    [alarms]
  );

  const topGoals = useMemo(
    () => goalNotes.filter((g) => !g.completed).slice(0, 2),
    [goalNotes]
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-8">
      {/* One UI Editorial Header + Horizontal Date Scroller */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#929CB0]">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}{' '}
            · {profile.trainingFocus}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F6FA]">
            {greeting}, {profile.displayName || 'Athlete'}
          </h1>
        </div>

        {/* 7-Day Swipeable Date Strip */}
        <div
          aria-label="Recent 7 days"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 -mx-1 px-1"
        >
          {dateStrip.map((day) => {
            const isSelected = selectedDate === day.iso;
            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => {
                  setSelectedDate(day.iso);
                  setOverrideSplitId('');
                  setExpandedExId(null);
                }}
                className={`snap-center flex-1 sm:flex-none min-w-[48px] sm:min-w-[54px] min-h-[62px] rounded-[20px] flex flex-col items-center justify-center gap-1 active:scale-[0.95] transition-all duration-150 shrink-0 ${
                  isSelected
                    ? 'liquid-glass-active text-white'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] text-[#929CB0]'
                }`}
              >
                <span className="text-[11px] font-medium">
                  {WEEKDAY_LABELS[day.dow]}
                </span>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#F4F6FA]">
                  {day.dayNum}
                </span>
                <span
                  className={`h-1 w-4 rounded-full ${
                    day.hasLog ? 'bg-[#60A5FA]' : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Hero Split: Today's Personal Plan Focal Anchor + Nox/Goals Side Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
        {/* Dominant Focal Anchor */}
        <div className="lg:col-span-7 oneui-glass rounded-[28px] p-5 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#93C5FD]">
                  {selectedDate === todayISO
                    ? "Today's NOX Programme"
                    : `Planned for ${formatShortDate(selectedDate)}`}
                  {activeSplit?.durationLabel ? ` · ${activeSplit.durationLabel}` : ''}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA] mt-1">
                  {isRecoveryDay
                    ? 'Sunday — Full Recovery'
                    : activeSplit
                    ? activeSplit.name
                    : 'No personal split scheduled'}
                </h2>
                {isRecoveryDay ? (
                  <p className="text-sm text-[#929CB0] mt-1">
                    Not another training day. Eat to grow, rest to adapt.
                  </p>
                ) : activeSplit?.focus ? (
                  <p className="text-sm text-[#929CB0] mt-1">{activeSplit.focus}</p>
                ) : null}
              </div>

              {splits.length > 0 && (
                <select
                  aria-label="Switch personal workout split"
                  value={activeSplit?.id || ''}
                  onChange={(e) => {
                    setOverrideSplitId(e.target.value);
                    setExpandedExId(null);
                  }}
                  className="w-full sm:w-auto h-11 sm:h-10 px-3.5 rounded-[16px] bg-white/[0.06] border border-white/[0.1] text-base sm:text-xs font-medium text-[#E2E8F0] focus:outline-none focus:border-[#60A5FA]"
                >
                  {isRecoveryDay && (
                    <option value="" className="bg-[#0D1019]">
                      Sunday Recovery
                    </option>
                  )}
                  {splits.map((sp) => (
                    <option key={sp.id} value={sp.id} className="bg-[#0D1019]">
                      {sp.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {isRecoveryDay ? (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-3 gap-3 border-y border-white/[0.07] py-4">
                  <div>
                    <div className="text-xs text-[#929CB0]">Protein</div>
                    <div className="font-mono tabular-nums text-base sm:text-lg font-semibold text-[#F4F6FA] mt-0.5">
                      75 g
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#929CB0]">Sleep</div>
                    <div className="font-mono tabular-nums text-base sm:text-lg font-semibold text-[#F4F6FA] mt-0.5">
                      7–9 hrs
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#929CB0]">Gain / Wk</div>
                    <div className="font-mono tabular-nums text-base sm:text-lg font-semibold text-[#F4F6FA] mt-0.5">
                      0.1–0.25 kg
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#BAC4D6] leading-relaxed">
                  Food priorities: Dal &amp; rice · Soy chunks · Roasted chana &amp; peanuts · Milk
                  &amp; curd · Eggs whenever available · Extra roti or rice.
                </p>
              </div>
            ) : activeSplit && activeSplit.exercises.length > 0 ? (
              <div className="divide-y divide-white/[0.07]">
                {activeSplit.exercises.map((ex, idx) => {
                  const isExpanded = expandedExId === ex.id;
                  const hasGuide = Boolean(ex.cue || ex.avoid || ex.steps?.length || ex.notes);
                  return (
                    <div key={ex.id} className="py-2.5 first:pt-1 space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          hasGuide && setExpandedExId(isExpanded ? null : ex.id)
                        }
                        className="w-full min-h-[48px] flex items-center justify-between gap-3 text-left active:opacity-80"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F4F6FA] truncate">
                            {String(idx + 1).padStart(2, '0')}. {ex.name}
                          </div>
                          <div className="text-xs text-[#929CB0] mt-0.5 truncate">
                            {ex.muscleGroup}
                            {ex.loadPrescription ? ` · ${ex.loadPrescription}` : ` · ${ex.trackingType}`}
                          </div>
                        </div>
                        <div className="font-mono tabular-nums text-xs text-[#D6DCE8] whitespace-nowrap shrink-0">
                          {ex.targetSets} × {ex.targetReps}
                        </div>
                      </button>

                      {isExpanded && hasGuide && (
                        <div className="pl-4 sm:pl-6 pr-1 pb-2 space-y-1.5 text-xs">
                          {ex.steps && ex.steps.length > 0 && (
                            <ol className="list-decimal list-inside space-y-1 text-[#BAC4D6]">
                              {ex.steps.map((step, sIdx) => (
                                <li key={sIdx}>{step}</li>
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
            ) : (
              <div className="py-8 text-sm text-[#929CB0]">
                Build your custom splits and exercises in the Plan tab to start logging.
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={() => onNavigateTab('plan')}
              className="w-full sm:w-auto min-h-[44px] px-4 rounded-[18px] text-xs font-medium text-[#BAC4D6] hover:text-white bg-white/[0.04] sm:bg-transparent hover:bg-white/[0.06] transition-colors whitespace-nowrap"
            >
              View Full Programme &amp; Guide
            </button>

            <button
              type="button"
              onClick={() => onStartLogSession(activeSplit?.id || splits[0]?.id)}
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-[20px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap shadow-lg shadow-[#3B82F6]/25"
            >
              <Plus className="w-4 h-4" />
              {isRecoveryDay ? 'Log Optional Session' : 'Log Session'}
            </button>
          </div>
        </div>

        {/* Right Side Panel: Nox Insight + Active Goal Notes + Next Alarm */}
        <div className="lg:col-span-5 oneui-glass rounded-[28px] p-5 sm:p-7 flex flex-col justify-between gap-6">
          {/* Nox AI Snapshot */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#93C5FD]">
                <BrainCircuit className="w-4 h-4" />
                <span>Nox AI Coach</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('nox')}
                className="text-xs font-medium text-[#D6DCE8] hover:text-white flex items-center gap-1"
              >
                Open Nox <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {noxReport ? (
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-[#F4F6FA] leading-snug">
                  {noxReport.headline}
                </p>
                <p className="text-xs text-[#929CB0] leading-relaxed">
                  {noxReport.lackingAreas[0]
                    ? `Priority gap: ${noxReport.lackingAreas[0].area} — ${noxReport.lackingAreas[0].evidence}`
                    : noxReport.executiveSummary}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#929CB0] leading-relaxed">
                Nox analyzes your logged sets, muscle-group balance, RPE trends, and Profile Goal
                Notes to show exactly what you&apos;re lacking and how to improve.
              </p>
            )}
          </div>

          <div className="border-t border-white/[0.07]" />

          {/* Active Goal Notes Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#D6DCE8]">
                Goal Notes (Profile)
              </span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-xs font-medium text-[#93C5FD] hover:text-white"
              >
                Edit Notes
              </button>
            </div>

            {topGoals.length > 0 ? (
              <div className="space-y-3">
                {topGoals.map((goal) => {
                  const pct =
                    goal.targetValue && goal.targetValue > 0
                      ? Math.min(
                          100,
                          Math.round(((goal.currentValue || 0) / goal.targetValue) * 100)
                        )
                      : 0;
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#F4F6FA] truncate">
                          {goal.title}
                        </span>
                        {goal.targetValue ? (
                          <span className="font-mono tabular-nums text-[#929CB0] shrink-0">
                            {goal.currentValue || 0}/{goal.targetValue} {goal.unit || ''}
                          </span>
                        ) : null}
                      </div>
                      {goal.targetValue ? (
                        <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#3B82F6]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#929CB0]">
                Open Profile (top left) to write and track your personal goals.
              </p>
            )}
          </div>

          <div className="border-t border-white/[0.07]" />

          {/* Next Workout Alarm Strip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-[14px] bg-white/[0.06] flex items-center justify-center text-[#93C5FD] shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#F4F6FA] truncate">
                  {nextAlarm
                    ? `${nextAlarm.time} · ${nextAlarm.label}`
                    : 'No workout alarm scheduled'}
                </div>
                <div className="text-xs text-[#929CB0]">
                  {nextAlarm?.enabled
                    ? 'Alarm active · custom sound ready'
                    : 'Paused · manage in top-right Settings'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[44px] px-4 rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.97] text-xs font-medium text-[#D6DCE8] shrink-0 transition-all"
            >
              Alarms
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label="Weekly Training Metrics"
        className="oneui-glass rounded-[28px] p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:divide-x lg:divide-white/[0.07]"
      >
        <div className="space-y-1">
          <div className="text-xs text-[#929CB0]">7-Day Volume</div>
          <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F4F6FA]">
            {kpis.weeklyVolume.toLocaleString()}
            <span className="text-sm font-normal text-[#929CB0] ml-1">
              {profile.weightUnit}
            </span>
          </div>
          <div
            className={`text-xs font-mono tabular-nums ${
              kpis.volumeDeltaPct >= 0 ? 'text-[#4ADE80]' : 'text-[#FCD34D]'
            }`}
          >
            {kpis.volumeDeltaPct >= 0 ? `+${kpis.volumeDeltaPct}%` : `${kpis.volumeDeltaPct}%`} vs
            prior 7d
          </div>
        </div>

        <div className="space-y-1 lg:pl-6">
          <div className="text-xs text-[#929CB0]">Sessions This Week</div>
          <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F4F6FA]">
            {kpis.sessionsThisWeek}
            <span className="text-sm font-normal text-[#929CB0] ml-1">
              / {kpis.weeklyTarget}
            </span>
          </div>
          <div className="text-xs text-[#929CB0]">
            {kpis.avgRpe > 0 ? `Avg effort RPE ${kpis.avgRpe}` : 'No sessions logged yet'}
          </div>
        </div>

        <div className="space-y-1 lg:pl-6">
          <div className="text-xs text-[#929CB0]">Consistency Rhythm</div>
          <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F4F6FA]">
            {kpis.streakCount}
            <span className="text-sm font-normal text-[#929CB0] ml-1">sessions</span>
          </div>
          <div className="text-xs text-[#929CB0]">Active uninterrupted cadence</div>
        </div>

        <div className="space-y-1 lg:pl-6">
          <div className="text-xs text-[#929CB0]">Goal Notes Progress</div>
          <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#F4F6FA]">
            {kpis.goalCompletionPct}%
          </div>
          <div className="text-xs text-[#929CB0]">
            {kpis.activeGoalsCount} active in Profile
          </div>
        </div>
      </section>

      {/* Recent Logged Sessions */}
      <section className="oneui-glass rounded-[28px] p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F6FA]">
              Recent Training Sessions
            </h2>
            <p className="text-xs text-[#929CB0] mt-0.5">
              Every logged session feeds your Progress charts and Nox AI diagnostics
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('progress')}
            className="text-xs font-medium text-[#93C5FD] hover:text-white flex items-center gap-1 whitespace-nowrap"
          >
            View Charts <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <p className="text-sm text-[#D6DCE8]">No workout sessions logged yet.</p>
            <p className="text-xs text-[#929CB0]">
              Log your first session from your personal plan to unlock trend charts and Nox coaching.
            </p>
            <button
              type="button"
              onClick={() => onStartLogSession(activeSplit?.id)}
              className="min-h-[42px] px-5 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold"
            >
              Log First Session
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {recentSessions.map((sess) => {
              const vol = computeSessionVolume(sess);
              const sets = computeSessionWorkingSets(sess);
              return (
                <div
                  key={sess.id}
                  className="py-4 first:pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#F4F6FA]">
                        {sess.splitName}
                      </span>
                      <span className="text-xs text-[#929CB0] font-mono tabular-nums">
                        {formatShortDate(sess.date)}
                      </span>
                    </div>
                    <div className="text-xs text-[#929CB0] font-mono tabular-nums">
                      {sets} sets · {sess.durationMin} min · RPE {sess.rpe} ·{' '}
                      {vol.toLocaleString()} {profile.weightUnit}
                    </div>
                    {sess.notes && (
                      <p className="text-xs text-[#BAC4D6] truncate max-w-2xl">
                        {sess.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditSession(sess)}
                      aria-label={`Edit ${sess.splitName} on ${sess.date}`}
                      className="min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.97] text-xs font-medium text-[#D6DCE8] flex items-center gap-1.5 transition-all"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(sess.id)}
                      aria-label={`Delete ${sess.splitName} on ${sess.date}`}
                      className="min-h-[44px] min-w-[44px] rounded-[14px] hover:bg-white/[0.08] active:scale-[0.95] text-[#929CB0] hover:text-[#FCA5A5] flex items-center justify-center transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
