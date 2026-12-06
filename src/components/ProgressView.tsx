import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { AppTab, WorkoutSession, WorkoutSplit } from '../types/workout';
import {
  buildDailySeries,
  buildExerciseProgression,
  buildMonthlySeries,
  buildMuscleBalance,
  buildWeeklySeries,
  getAllLoggedExerciseNames,
} from '../lib/analytics';

interface ProgressViewProps {
  sessions: WorkoutSession[];
  splits: WorkoutSplit[];
  weightUnit: 'kg' | 'lb';
  onNavigateTab: (tab: AppTab) => void;
  onStartLogSession: () => void;
}

type Timeframe = 'daily' | 'weekly' | 'monthly';
type MetricKey = 'volume' | 'duration' | 'sessions' | 'avgRpe';

const TIMEFRAMES: Array<{ id: Timeframe; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

const METRICS: Array<{ id: MetricKey; label: string; unitSuffix: string }> = [
  { id: 'volume', label: 'Volume', unitSuffix: '' },
  { id: 'duration', label: 'Duration', unitSuffix: ' min' },
  { id: 'sessions', label: 'Sessions', unitSuffix: '' },
  { id: 'avgRpe', label: 'Avg RPE', unitSuffix: ' /10' },
];

export const ProgressView: React.FC<ProgressViewProps> = ({
  sessions,
  splits,
  weightUnit,
  onNavigateTab,
  onStartLogSession,
}) => {
  const [timeframe, setTimeframe] = useState<Timeframe>('daily');
  const [metric, setMetric] = useState<MetricKey>('volume');

  const exerciseNames = useMemo(
    () => getAllLoggedExerciseNames(sessions, splits),
    [sessions, splits]
  );
  const [selectedExercise, setSelectedExercise] = useState<string>(
    exerciseNames[0] || ''
  );

  const activeExercise = exerciseNames.includes(selectedExercise)
    ? selectedExercise
    : exerciseNames[0] || '';

  const series = useMemo(() => {
    if (timeframe === 'daily') return buildDailySeries(sessions, 14);
    if (timeframe === 'weekly') return buildWeeklySeries(sessions, 8);
    return buildMonthlySeries(sessions, 6);
  }, [sessions, timeframe]);

  const exercisePoints = useMemo(
    () => (activeExercise ? buildExerciseProgression(sessions, activeExercise) : []),
    [sessions, activeExercise]
  );

  const muscleBalance = useMemo(() => {
    const days = timeframe === 'daily' ? 7 : timeframe === 'weekly' ? 14 : 30;
    return buildMuscleBalance(sessions, days);
  }, [sessions, timeframe]);

  const periodTotals = useMemo(() => {
    const totalVol = series.reduce((a, p) => a + p.volume, 0);
    const totalDur = series.reduce((a, p) => a + p.duration, 0);
    const totalSess = series.reduce((a, p) => a + p.sessions, 0);
    const rpePoints = series.filter((p) => p.avgRpe > 0);
    const meanRpe =
      rpePoints.length > 0
        ? (rpePoints.reduce((a, p) => a + p.avgRpe, 0) / rpePoints.length).toFixed(1)
        : '0.0';
    return { totalVol, totalDur, totalSess, meanRpe };
  }, [series]);

  const undertrainedMuscle = useMemo(() => {
    const strengthMuscles = muscleBalance.filter((m) => m.muscle !== 'Cardio');
    return [...strengthMuscles].sort(
      (a, b) => a.sets / Math.max(1, a.targetSets) - b.sets / Math.max(1, b.targetSets)
    )[0];
  }, [muscleBalance]);

  const peakExerciseStats = useMemo(() => {
    if (exercisePoints.length === 0) return null;
    const maxWeight = Math.max(...exercisePoints.map((p) => p.peakWeight));
    const max1RM = Math.max(...exercisePoints.map((p) => p.est1RM));
    const latest = exercisePoints[exercisePoints.length - 1];
    return { maxWeight, max1RM, latest };
  }, [exercisePoints]);

  if (sessions.length === 0) {
    return (
      <div className="oneui-glass rounded-[28px] p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#F4F6FA]">
          Progress Analytics
        </h1>
        <p className="text-sm text-[#929CB0] max-w-md mx-auto">
          Log your first training session to unlock daily, weekly, and monthly progression charts,
          estimated 1RM curves, and muscle-group balance diagnostics.
        </p>
        <button
          type="button"
          onClick={onStartLogSession}
          className="min-h-[44px] px-6 rounded-[20px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold"
        >
          Log First Session
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header + Semi-Round Liquid Glass Timeframe Control */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#93C5FD]">Training Telemetry</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F6FA]">
            Progress Analysis
          </h1>
        </div>

        {/* Semi-Round Liquid Glass Daily / Weekly / Monthly Switcher */}
        <div
          role="tablist"
          aria-label="Progress Timeframe"
          className="w-full md:w-auto grid grid-cols-3 md:inline-flex items-center gap-1 p-1.5 rounded-[26px] liquid-glass-dock"
        >
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf.id;
            return (
              <button
                key={tf.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTimeframe(tf.id)}
                className={`relative min-h-[44px] md:min-h-[40px] px-4 md:px-5 rounded-[20px] text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-white' : 'text-[#929CB0] hover:text-[#E2E8F0]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="progress-tf"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[20px] liquid-glass-active"
                  />
                )}
                <span className="relative z-10">{tf.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Progression Chart Card */}
      <section className="oneui-glass rounded-[28px] p-5 sm:p-7 space-y-5 sm:space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F4F6FA]">
              {timeframe === 'daily'
                ? 'Daily Trend (Last 14 Days)'
                : timeframe === 'weekly'
                ? 'Weekly Trend (Last 8 Weeks)'
                : 'Monthly Trend (Last 6 Months)'}
            </h2>
            <div className="text-xs text-[#929CB0] font-mono tabular-nums flex flex-wrap gap-x-2.5 gap-y-1">
              <span>
                Vol: {periodTotals.totalVol.toLocaleString()} {weightUnit}
              </span>
              <span aria-hidden="true">·</span>
              <span>Sessions: {periodTotals.totalSess}</span>
              <span aria-hidden="true">·</span>
              <span>{periodTotals.totalDur} min</span>
              <span aria-hidden="true">·</span>
              <span>RPE {periodTotals.meanRpe}</span>
            </div>
          </div>

          {/* Metric Filter Buttons (Horizontal swipeable on small phones) */}
          <div className="flex items-center gap-1 p-1 rounded-[18px] bg-white/[0.04] border border-white/[0.08] overflow-x-auto no-scrollbar w-full sm:w-auto">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`flex-1 sm:flex-none min-h-[40px] sm:min-h-[36px] px-3.5 rounded-[14px] text-xs font-medium transition-colors whitespace-nowrap ${
                  metric === m.id
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#929CB0] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[245px] sm:h-[330px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {metric === 'sessions' ? (
              <BarChart data={series} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  minTickGap={22}
                  tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  width={34}
                  tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="oneui-sheet rounded-[16px] px-3.5 py-2.5 text-xs space-y-1">
                        <div className="font-semibold text-[#F4F6FA]">{p.fullLabel}</div>
                        <div className="font-mono tabular-nums text-[#93C5FD]">
                          {p.sessions} session{p.sessions === 1 ? '' : 's'}
                        </div>
                        <div className="font-mono tabular-nums text-[#929CB0]">
                          {p.volume.toLocaleString()} {weightUnit} · {p.duration} min
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="sessions" fill="#3B82F6" radius={[10, 10, 4, 4]} maxBarSize={44} />
              </BarChart>
            ) : (
              <AreaChart data={series} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="noxAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="label"
                  minTickGap={22}
                  tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  width={42}
                  tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  domain={metric === 'avgRpe' ? [0, 10] : ['auto', 'auto']}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="oneui-sheet rounded-[16px] px-3.5 py-2.5 text-xs space-y-1">
                        <div className="font-semibold text-[#F4F6FA]">{p.fullLabel}</div>
                        <div className="font-mono tabular-nums text-[#93C5FD]">
                          Volume: {p.volume.toLocaleString()} {weightUnit}
                        </div>
                        <div className="font-mono tabular-nums text-[#D6DCE8]">
                          Duration: {p.duration} min · Sets: {p.sets}
                        </div>
                        <div className="font-mono tabular-nums text-[#929CB0]">
                          Avg RPE: {p.avgRpe > 0 ? `${p.avgRpe}/10` : 'Rest'}
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="#60A5FA"
                  strokeWidth={2.5}
                  fill="url(#noxAreaFill)"
                  activeDot={{ r: 5, fill: '#93C5FD', stroke: '#07080B', strokeWidth: 2 }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary 2-Column Analytics: Exercise Progression + Muscle Group Balance */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Exercise Strength / Progression Chart */}
        <div className="oneui-glass rounded-[28px] p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F6FA]">
                Exercise Progression
              </h2>
              {peakExerciseStats ? (
                <p className="text-xs text-[#929CB0] font-mono tabular-nums mt-0.5">
                  Peak {peakExerciseStats.maxWeight} {weightUnit} · Est. 1RM{' '}
                  {peakExerciseStats.max1RM} {weightUnit}
                </p>
              ) : (
                <p className="text-xs text-[#929CB0] mt-0.5">
                  Track top-set weight &amp; estimated 1RM over time
                </p>
              )}
            </div>

            <select
              aria-label="Select exercise to chart"
              value={activeExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="w-full sm:w-auto sm:max-w-[220px] h-11 sm:h-10 px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.1] text-base sm:text-xs font-medium text-[#F4F6FA] focus:outline-none focus:border-[#60A5FA]"
            >
              {exerciseNames.map((name) => (
                <option key={name} value={name} className="bg-[#0D1019]">
                  {name}
                </option>
              ))}
            </select>
          </div>

          {exercisePoints.length > 0 ? (
            <div className="h-[230px] sm:h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={exercisePoints}
                  margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    minTickGap={22}
                    tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    width={40}
                    tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const p = payload[0].payload;
                      return (
                        <div className="oneui-sheet rounded-[16px] px-3.5 py-2.5 text-xs space-y-1">
                          <div className="font-semibold text-[#F4F6FA]">{p.label}</div>
                          {p.peakWeight > 0 ? (
                            <>
                              <div className="font-mono tabular-nums text-[#60A5FA]">
                                Top Weight: {p.peakWeight} {weightUnit}
                              </div>
                              <div className="font-mono tabular-nums text-[#4ADE80]">
                                Est. 1RM: {p.est1RM} {weightUnit}
                              </div>
                            </>
                          ) : (
                            <div className="font-mono tabular-nums text-[#60A5FA]">
                              Total Reps: {p.totalReps} · Time: {p.durationMin} min
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  {exercisePoints.some((p) => p.est1RM > 0) ? (
                    <>
                      <Line
                        type="monotone"
                        dataKey="est1RM"
                        name="Est. 1RM"
                        stroke="#22C55E"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#22C55E', strokeWidth: 0 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="peakWeight"
                        name="Top Weight"
                        stroke="#60A5FA"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#60A5FA', strokeWidth: 0 }}
                      />
                    </>
                  ) : (
                    <Line
                      type="monotone"
                      dataKey="totalReps"
                      name="Total Reps"
                      stroke="#60A5FA"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#60A5FA', strokeWidth: 0 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[230px] sm:h-[250px] flex items-center justify-center text-xs text-[#929CB0]">
              No logged sets for {activeExercise} yet.
            </div>
          )}
        </div>

        {/* Muscle Group Balance Chart */}
        <div className="oneui-glass rounded-[28px] p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F6FA]">
                Muscle Group Set Balance
              </h2>
              <p className="text-xs text-[#929CB0] mt-0.5">
                Logged sets vs. balanced target (
                {timeframe === 'daily'
                  ? 'last 7 days'
                  : timeframe === 'weekly'
                  ? 'last 14 days'
                  : 'last 30 days'}
                )
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('nox')}
              className="min-h-[36px] text-xs font-medium text-[#93C5FD] hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Ask Nox <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-[230px] sm:h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={muscleBalance}
                layout="vertical"
                margin={{ top: 4, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#929CB0', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="muscle"
                  width={68}
                  tick={{ fill: '#D6DCE8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="oneui-sheet rounded-[16px] px-3.5 py-2.5 text-xs space-y-1">
                        <div className="font-semibold text-[#F4F6FA]">{p.muscle}</div>
                        <div className="font-mono tabular-nums text-[#60A5FA]">
                          Logged: {p.sets} sets
                        </div>
                        <div className="font-mono tabular-nums text-[#929CB0]">
                          Target benchmark: {p.targetSets} sets
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="targetSets"
                  fill="rgba(255,255,255,0.12)"
                  radius={[0, 6, 6, 0]}
                  barSize={10}
                />
                <Bar dataKey="sets" fill="#3B82F6" radius={[0, 8, 8, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {undertrainedMuscle && (
            <div className="text-xs text-[#BAC4D6] border-t border-white/[0.07] pt-3">
              Lowest relative volume:{' '}
              <span className="font-semibold text-[#FCD34D]">
                {undertrainedMuscle.muscle}
              </span>{' '}
              ({undertrainedMuscle.sets} / {undertrainedMuscle.targetSets} target sets).
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
