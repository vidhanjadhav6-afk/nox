export type AppTab = 'today' | 'progress' | 'plan' | 'nox';

export type TrackingType = 'weighted' | 'bodyweight' | 'timed';

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Legs'
  | 'Shoulders'
  | 'Arms'
  | 'Core'
  | 'Cardio';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Cardio',
];

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export interface PlanExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  trackingType: TrackingType;
  targetSets: number;
  targetReps: string;
  targetDurationMin?: number;
  loadPrescription?: string;
  steps?: string[];
  cue?: string;
  avoid?: string;
  notes?: string;
}

export interface WorkoutSplit {
  id: string;
  name: string;
  focus: string;
  durationLabel?: string;
  scheduledDays: number[]; // 0 = Sun .. 6 = Sat
  exercises: PlanExercise[];
}

export interface LoggedSet {
  id: string;
  weight?: number; // in user's preferred unit
  reps?: number;
  durationMin?: number;
  distanceKm?: number;
  completed: boolean;
}

export interface LoggedExerciseEntry {
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  trackingType: TrackingType;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO
  splitId: string;
  splitName: string;
  durationMin: number;
  rpe: number; // 1-10
  notes: string;
  entries: LoggedExerciseEntry[];
}

export type GoalNoteCategory =
  | 'Strength'
  | 'Consistency'
  | 'Volume'
  | 'Cardio'
  | 'Technique';

export interface GoalNote {
  id: string;
  title: string;
  noteBody: string;
  category: GoalNoteCategory;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  deadline?: string; // YYYY-MM-DD
  completed: boolean;
  pinned?: boolean;
  updatedAt: string;
}

export interface UserProfile {
  displayName: string;
  trainingFocus: string;
  weightUnit: 'kg' | 'lb';
  weeklySessionTarget: number;
}

export type BuiltInSoundId = 'horizon' | 'obsidian' | 'crisp' | 'ascent';

export interface CustomSoundMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  addedAt: string;
}

export interface WorkoutAlarm {
  id: string;
  label: string;
  time: string; // HH:MM (24h)
  daysOfWeek: number[]; // 0..6, empty = every day
  enabled: boolean;
  soundId: string; // BuiltInSoundId or CustomSoundMeta.id
  splitId?: string;
  snoozeMin: number;
}

export interface NoxLackingArea {
  area: string;
  priority: 'High Priority' | 'Moderate' | 'Watch';
  evidence: string;
  impact: string;
}

export interface NoxSessionImprovement {
  title: string;
  targetSplit: string;
  action: string;
  expectedOutcome: string;
}

export interface NoxGoalCheck {
  goalTitle: string;
  status: 'On Track' | 'Needs Push' | 'At Risk';
  recommendation: string;
}

export interface NoxAuditReport {
  headline: string;
  executiveSummary: string;
  readinessLabel: string;
  lackingAreas: NoxLackingArea[];
  sessionImprovements: NoxSessionImprovement[];
  goalCheck: NoxGoalCheck[];
  generatedAt: string;
}

export interface NoxChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface NoxFormState {
  profile: UserProfile;
  splits: WorkoutSplit[];
  sessions: WorkoutSession[];
  goalNotes: GoalNote[];
  alarms: WorkoutAlarm[];
  defaultAlarmSoundId: string;
  customSounds: CustomSoundMeta[];
  noxReport: NoxAuditReport | null;
  noxChat: NoxChatMessage[];
  isSampleData: boolean;
}
