import {
  GoalNote,
  MUSCLE_GROUPS,
  MuscleGroup,
  NoxFormState,
  WorkoutAlarm,
  WorkoutSession,
  WorkoutSplit,
} from '../types/workout';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function computeSessionVolume(session: WorkoutSession): number {
  let total = 0;
  for (const entry of session.entries) {
    for (const s of entry.sets) {
      if (!s.completed) continue;
      if (entry.trackingType === 'weighted') {
        total += (s.weight || 0) * (s.reps || 0);
      } else if (entry.trackingType === 'bodyweight') {
        total += (s.reps || 0) * 15; // scaled bodyweight effort points for consistent charting
      }
    }
  }
  return Math.round(total);
}

export function computeSessionWorkingSets(session: WorkoutSession): number {
  let sets = 0;
  for (const entry of session.entries) {
    sets += entry.sets.filter((s) => s.completed).length;
  }
  return sets;
}

export function computeEstimated1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
}

export function computeStreakDays(sessions: WorkoutSession[]): number {
  if (sessions.length === 0) return 0;
  const uniqueDates = new Set(sessions.map((s) => s.date));
  const sorted = Array.from(uniqueDates).sort().reverse();
  const today = getTodayISO();

  const daysBetween = (a: string, b: string) => {
    const da = new Date(a + 'T12:00:00').getTime();
    const db = new Date(b + 'T12:00:00').getTime();
    return Math.round(Math.abs(da - db) / 86_400_000);
  };

  // Allow up to 2 rest days without breaking a training consistency streak
  if (daysBetween(today, sorted[0]) > 2) return 0;
  let activeWeeksOrSessions = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (daysBetween(sorted[i - 1], sorted[i]) <= 3) {
      activeWeeksOrSessions++;
    } else {
      break;
    }
  }
  return activeWeeksOrSessions;
}

export function computeDashboardKPIs(
  sessions: WorkoutSession[],
  goalNotes: GoalNote[],
  weeklyTarget: number
) {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const cutoff7 = `${sevenDaysAgo.getFullYear()}-${String(sevenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysAgo.getDate()).padStart(2, '0')}`;

  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(now.getDate() - 13);
  const cutoff14 = `${fourteenDaysAgo.getFullYear()}-${String(fourteenDaysAgo.getMonth() + 1).padStart(2, '0')}-${String(fourteenDaysAgo.getDate()).padStart(2, '0')}`;

  const thisWeek = sessions.filter((s) => s.date >= cutoff7);
  const prevWeek = sessions.filter((s) => s.date >= cutoff14 && s.date < cutoff7);

  const weeklyVolume = thisWeek.reduce((acc, s) => acc + computeSessionVolume(s), 0);
  const prevVolume = prevWeek.reduce((acc, s) => acc + computeSessionVolume(s), 0);
  const volumeDeltaPct =
    prevVolume > 0 ? Math.round(((weeklyVolume - prevVolume) / prevVolume) * 100) : 0;

  const avgRpe =
    thisWeek.length > 0
      ? Number((thisWeek.reduce((a, s) => a + s.rpe, 0) / thisWeek.length).toFixed(1))
      : 0;

  const trackedGoals = goalNotes.filter((g) => g.targetValue && g.targetValue > 0);
  let goalCompletionPct = 0;
  if (goalNotes.length > 0) {
    const ratios = goalNotes.map((g) => {
      if (g.completed) return 1;
      if (g.targetValue && g.targetValue > 0) {
        return Math.min(1, Math.max(0, (g.currentValue || 0) / g.targetValue));
      }
      return 0;
    });
    goalCompletionPct = Math.round(
      (ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100
    );
  }

  return {
    weeklyVolume,
    volumeDeltaPct,
    sessionsThisWeek: thisWeek.length,
    weeklyTarget,
    avgRpe,
    streakCount: computeStreakDays(sessions),
    goalCompletionPct,
    activeGoalsCount: goalNotes.filter((g) => !g.completed).length,
    trackedGoalsCount: trackedGoals.length,
  };
}

export interface ChartPoint {
  label: string;
  fullLabel: string;
  volume: number;
  duration: number;
  sessions: number;
  avgRpe: number;
  sets: number;
}

export function buildDailySeries(sessions: WorkoutSession[], days = 14): ChartPoint[] {
  const points: ChartPoint[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const matched = sessions.filter((s) => s.date === iso);
    const volume = matched.reduce((a, s) => a + computeSessionVolume(s), 0);
    const duration = matched.reduce((a, s) => a + s.durationMin, 0);
    const sets = matched.reduce((a, s) => a + computeSessionWorkingSets(s), 0);
    const avgRpe =
      matched.length > 0
        ? Number((matched.reduce((a, s) => a + s.rpe, 0) / matched.length).toFixed(1))
        : 0;

    points.push({
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      fullLabel: dt.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      volume,
      duration,
      sessions: matched.length,
      avgRpe,
      sets,
    });
  }
  return points;
}

export function buildWeeklySeries(sessions: WorkoutSession[], weeks = 8): ChartPoint[] {
  const points: ChartPoint[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let w = weeks - 1; w >= 0; w--) {
    const end = new Date(today);
    end.setDate(today.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);

    const startIso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
    const endIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;

    const matched = sessions.filter((s) => s.date >= startIso && s.date <= endIso);
    const volume = matched.reduce((a, s) => a + computeSessionVolume(s), 0);
    const duration = matched.reduce((a, s) => a + s.durationMin, 0);
    const sets = matched.reduce((a, s) => a + computeSessionWorkingSets(s), 0);
    const avgRpe =
      matched.length > 0
        ? Number((matched.reduce((a, s) => a + s.rpe, 0) / matched.length).toFixed(1))
        : 0;

    points.push({
      label: w === 0 ? 'This Wk' : `W-${w}`,
      fullLabel: `${formatShortDate(startIso)} – ${formatShortDate(endIso)}`,
      volume,
      duration,
      sessions: matched.length,
      avgRpe,
      sets,
    });
  }
  return points;
}

export function buildMonthlySeries(sessions: WorkoutSession[], months = 6): ChartPoint[] {
  const points: ChartPoint[] = [];
  const now = new Date();

  for (let m = months - 1; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const keyPrefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const matched = sessions.filter((s) => s.date.startsWith(keyPrefix));
    const volume = matched.reduce((a, s) => a + computeSessionVolume(s), 0);
    const duration = matched.reduce((a, s) => a + s.durationMin, 0);
    const sets = matched.reduce((a, s) => a + computeSessionWorkingSets(s), 0);
    const avgRpe =
      matched.length > 0
        ? Number((matched.reduce((a, s) => a + s.rpe, 0) / matched.length).toFixed(1))
        : 0;

    points.push({
      label: dt.toLocaleDateString('en-US', { month: 'short' }),
      fullLabel: dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      volume,
      duration,
      sessions: matched.length,
      avgRpe,
      sets,
    });
  }
  return points;
}

export interface ExerciseProgressPoint {
  date: string;
  label: string;
  peakWeight: number;
  est1RM: number;
  totalReps: number;
  durationMin: number;
}

export function getAllLoggedExerciseNames(
  sessions: WorkoutSession[],
  splits: WorkoutSplit[]
): string[] {
  const set = new Set<string>();
  for (const s of sessions) {
    for (const e of s.entries) set.add(e.exerciseName);
  }
  for (const sp of splits) {
    for (const e of sp.exercises) set.add(e.name);
  }
  return Array.from(set);
}

export function buildExerciseProgression(
  sessions: WorkoutSession[],
  exerciseName: string
): ExerciseProgressPoint[] {
  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
  const points: ExerciseProgressPoint[] = [];

  for (const sess of sorted) {
    const entry = sess.entries.find((e) => e.exerciseName === exerciseName);
    if (!entry) continue;
    const completed = entry.sets.filter((s) => s.completed);
    if (completed.length === 0) continue;

    let peakWeight = 0;
    let best1RM = 0;
    let totalReps = 0;
    let durationMin = 0;

    for (const s of completed) {
      const w = s.weight || 0;
      const r = s.reps || 0;
      if (w > peakWeight) peakWeight = w;
      const rm = computeEstimated1RM(w, r);
      if (rm > best1RM) best1RM = rm;
      totalReps += r;
      durationMin += s.durationMin || 0;
    }

    points.push({
      date: sess.date,
      label: formatShortDate(sess.date),
      peakWeight,
      est1RM: best1RM,
      totalReps,
      durationMin,
    });
  }

  return points;
}

export interface MuscleBalancePoint {
  muscle: MuscleGroup;
  sets: number;
  targetSets: number;
}

export function buildMuscleBalance(
  sessions: WorkoutSession[],
  days = 14
): MuscleBalancePoint[] {
  const now = new Date();
  now.setDate(now.getDate() - (days - 1));
  const cutoff = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const counts: Record<MuscleGroup, number> = {
    Chest: 0,
    Back: 0,
    Legs: 0,
    Shoulders: 0,
    Arms: 0,
    Core: 0,
    Cardio: 0,
  };

  for (const sess of sessions) {
    if (sess.date < cutoff) continue;
    for (const entry of sess.entries) {
      const completed = entry.sets.filter((s) => s.completed).length;
      if (entry.muscleGroup in counts) {
        counts[entry.muscleGroup] += completed;
      }
    }
  }

  const weeksFactor = Math.max(1, days / 7);
  const weeklyTargets: Record<MuscleGroup, number> = {
    Chest: 12,
    Back: 14,
    Legs: 14,
    Shoulders: 10,
    Arms: 8,
    Core: 6,
    Cardio: 2,
  };

  return MUSCLE_GROUPS.map((muscle) => ({
    muscle,
    sets: counts[muscle],
    targetSets: Math.round(weeklyTargets[muscle] * weeksFactor),
  }));
}

export function buildNoxContextPayload(state: NoxFormState) {
  const recentSessions = [...state.sessions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 18)
    .map((s) => ({
      date: s.date,
      splitName: s.splitName,
      durationMin: s.durationMin,
      rpe: s.rpe,
      volume: computeSessionVolume(s),
      notes: s.notes,
      exercises: s.entries.map((e) => ({
        name: e.exerciseName,
        muscle: e.muscleGroup,
        sets: e.sets
          .filter((x) => x.completed)
          .map((x) =>
            e.trackingType === 'timed'
              ? `${x.durationMin || 0}m${x.distanceKm ? `/${x.distanceKm}km` : ''}`
              : e.trackingType === 'bodyweight'
              ? `${x.reps || 0} reps`
              : `${x.weight || 0}${state.profile.weightUnit}x${x.reps || 0}`
          ),
      })),
    }));

  const muscleBalance14d = buildMuscleBalance(state.sessions, 14);
  const kpis = computeDashboardKPIs(
    state.sessions,
    state.goalNotes,
    state.profile.weeklySessionTarget
  );

  return {
    profile: state.profile,
    programmeRules: {
      focus: '12-week Muscle Growth + Tennis Cricket programme (Discipline over emotion)',
      progressionRule:
        'Leave 2-3 reps in the tank; hit top of rep range across all sets with clean form before adding small weight.',
      recoveryRule: 'Sunday is full recovery; rest 90-120s big lifts, 45-75s smaller lifts.',
      fuelTargets: '75g daily protein, 7-9 hrs sleep, 0.1-0.25 kg/wk weight gain.',
    },
    kpis,
    personalSplits: state.splits.map((sp) => ({
      name: sp.name,
      focus: sp.focus,
      exercises: sp.exercises.map((e) => `${e.name} (${e.muscleGroup}, ${e.targetSets}x${e.targetReps})`),
    })),
    muscleBalanceLast14Days: muscleBalance14d,
    goalNotes: state.goalNotes.map((g) => ({
      title: g.title,
      category: g.category,
      notes: g.noteBody,
      progress: g.targetValue ? `${g.currentValue || 0}/${g.targetValue} ${g.unit || ''}` : 'Qualitative note',
      deadline: g.deadline || 'None',
      completed: g.completed,
    })),
    recentSessions,
  };
}

export function generateAlarmICS(alarms: WorkoutAlarm[], splits: WorkoutSplit[]): string {
  const dayMap = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NoxForm//Workout Alarms//EN',
  ];

  const enabled = alarms.filter((a) => a.enabled);
  const list = enabled.length > 0 ? enabled : alarms;

  for (const alarm of list) {
    const [hh, mm] = alarm.time.split(':').map(Number);
    const start = new Date();
    start.setHours(hh || 7, mm || 0, 0, 0);
    const dtStart = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}T${pad(hh || 7)}${pad(mm || 0)}00`;
    const splitName = splits.find((s) => s.id === alarm.splitId)?.name || 'Personal Workout';

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${alarm.id}@noxform.app`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push('DURATION:PT45M');
    lines.push(`SUMMARY:${alarm.label || 'NoxForm Workout'}`);
    lines.push(`DESCRIPTION:Scheduled session — ${splitName}`);
    if (alarm.daysOfWeek.length > 0) {
      lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${alarm.daysOfWeek.map((d) => dayMap[d]).join(',')}`);
    } else {
      lines.push('RRULE:FREQ=DAILY');
    }
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:PT0M');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${alarm.label || 'Workout Alarm'}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
