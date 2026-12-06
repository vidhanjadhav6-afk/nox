import {
  GoalNote,
  NoxFormState,
  WorkoutAlarm,
  WorkoutSession,
  WorkoutSplit,
} from '../types/workout';

function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const NOX_PROGRAMME_GUIDE = {
  title: 'NOX 12-Week Athlete Programme',
  subtitle: 'Muscle Growth + Tennis Cricket · Discipline over emotion.',
  pdfUrl: '/assets/aistudio/NOX_How_To_Train_4d7af0aa.pdf',
  beforeYouStart: [
    'Leave 2–3 reps in the tank. Finish most sets feeling you could do 2–3 more good reps.',
    'Start with the empty bar and body weight. Add load only when technique stays clean.',
    'Warm up 5–7 minutes before every strength session.',
    'Rest 90–120 sec after big lifts, 45–75 sec after smaller ones.',
    'Never train through sharp pain. If unusually sore or tired, do less, not more.',
    'Log every set. Reps and load are how you know you are getting stronger.',
    'Sunday is full recovery. Not another training day.',
  ],
  progressionRule:
    'Hit the top of the rep range on every set with good form (for example 3 × 12), then add a small amount of weight and drop back to the lower rep target (3 × 10). Repeat. Never add weight out of impatience.',
  weeklyOverview: [
    { day: 'Mon', session: 'Upper A - Strength', time: '40–45 min' },
    { day: 'Tue', session: 'Lower A - Strength', time: '40–45 min' },
    { day: 'Wed', session: 'Cricket speed & agility', time: '20–25 min' },
    { day: 'Thu', session: 'Upper B - Muscle growth', time: '40–45 min' },
    { day: 'Fri', session: 'Lower B - Strength', time: '40–45 min' },
    { day: 'Sat', session: 'Batting + mobility', time: '30–40 min' },
    { day: 'Sun', session: 'Full recovery', time: 'Rest' },
  ],
  fuelTargets: [
    { label: 'Daily Protein', value: '75 g' },
    { label: 'Daily Sleep', value: '7–9 hours' },
    { label: 'Weight Gain', value: '0.1–0.25 kg / week' },
  ],
  foodPriorities: [
    'Dal and rice',
    'Soy chunks',
    'Roasted chana and peanuts',
    'Milk and curd',
    'Eggs whenever available',
    'Extra roti or rice to support weight gain',
  ],
  fuelNote:
    'If you get full quickly or have acidity, eat smaller, more frequent meals instead of forcing huge ones.',
};

export const STARTER_SPLITS: WorkoutSplit[] = [
  {
    id: 'nox-upper-a',
    name: 'Upper A — Strength',
    focus: 'Push-ups, barbell floor press, bent-over row, shoulders & core stability',
    durationLabel: '40–45 min',
    scheduledDays: [1],
    exercises: [
      {
        id: 'ex-01-pushups',
        name: 'Push-ups',
        muscleGroup: 'Chest',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '4-6',
        loadPrescription: 'Body weight',
        steps: [
          'Hands just wider than shoulders, body in one straight line from head to heels.',
          'Squeeze your glutes and brace your abs.',
          'Lower your chest toward the floor, elbows about 45 degrees from your body.',
          'Press the floor away until your arms are straight.',
        ],
        cue: 'Move your whole body as one plank.',
        avoid: 'Sagging hips, flaring elbows wide, half reps.',
        notes: "Can't do 4 clean reps? Use incline push-ups (hands on a sturdy raised surface).",
      },
      {
        id: 'ex-02-floor-press',
        name: 'Barbell floor press',
        muscleGroup: 'Chest',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '8-10',
        loadPrescription: 'Empty bar',
        steps: [
          'Lie on your back, knees bent, feet flat. Hold the empty bar slightly wider than shoulder-width, over your chest.',
          'Lower slowly until your upper arms lightly touch the floor.',
          'Pause for a beat, then press the bar straight up.',
          'Lock out over your chest, then repeat.',
        ],
        cue: 'Wrists stacked over elbows.',
        avoid: 'Bouncing off the floor, elbows flared to 90 degrees.',
        notes: "Empty bar only. If you can't set the bar up safely, skip it.",
      },
      {
        id: 'ex-03-bent-over-row',
        name: 'Bent-over row',
        muscleGroup: 'Back',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '10',
        loadPrescription: 'Empty bar, test +10 kg',
        steps: [
          'Feet hip-width, hinge at the hips until your torso is about 45 degrees, back flat.',
          'Let the bar hang below your knees, arms straight.',
          'Pull the bar to your lower ribs, elbows close to your body.',
          'Squeeze your shoulder blades for 1 sec, then lower with control.',
        ],
        cue: 'Pull your elbows toward your hips.',
        avoid: 'Rounding your lower back, jerking the weight up with momentum.',
      },
      {
        id: 'ex-04-pike-pushups',
        name: 'Pike push-ups',
        muscleGroup: 'Shoulders',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '5-8',
        loadPrescription: 'Body weight',
        steps: [
          'Start in an upside-down V: hands shoulder-width, hips high, legs nearly straight.',
          'Bend your elbows and lower the top of your head toward the floor between your hands.',
          'Press back up to the starting V.',
        ],
        cue: 'Keep hips high; your head travels forward.',
        avoid: 'Dropping the hips so it becomes a regular push-up.',
      },
      {
        id: 'ex-05-lateral-raises',
        name: 'Lateral raises',
        muscleGroup: 'Shoulders',
        trackingType: 'weighted',
        targetSets: 2,
        targetReps: '12-15',
        loadPrescription: 'Light water bottles',
        steps: [
          'Stand tall with a bottle in each hand at your sides, slight bend in the elbows.',
          'Raise your arms out to the sides to shoulder height.',
          'Lower slowly over 2–3 seconds.',
        ],
        cue: 'Lead with your elbows, not your hands.',
        avoid: 'Shrugging your shoulders, swinging your torso.',
      },
      {
        id: 'ex-06-plank',
        name: 'Plank',
        muscleGroup: 'Core',
        trackingType: 'timed',
        targetSets: 2,
        targetReps: '30 sec',
        targetDurationMin: 0.5,
        loadPrescription: 'Body weight',
        steps: [
          'Forearms on the floor, elbows directly under shoulders.',
          'Legs straight, up on your toes.',
          'Squeeze glutes, pull ribs down, hold a straight line from head to heels.',
          'Breathe steadily.',
        ],
        cue: 'Imagine pulling your elbows toward your toes.',
        avoid: 'Hips sagging or piking up.',
      },
    ],
  },
  {
    id: 'nox-lower-a',
    name: 'Lower A — Strength',
    focus: 'Backpack squats, Romanian deadlift, unilateral leg strength & core control',
    durationLabel: '40–45 min',
    scheduledDays: [2],
    exercises: [
      {
        id: 'ex-07-backpack-squat',
        name: 'Backpack squat',
        muscleGroup: 'Legs',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '10',
        loadPrescription: '3–5 kg backpack',
        steps: [
          'Hug the backpack to your chest. Feet shoulder-width, toes slightly out.',
          'Sit your hips back and down, chest tall.',
          'Go as deep as you can with your heels flat and knees tracking over your toes.',
          'Drive through your whole foot to stand.',
        ],
        cue: 'Spread the floor apart with your feet.',
        avoid: 'Heels lifting, knees caving in, chest dropping.',
      },
      {
        id: 'ex-08-rdl',
        name: 'Romanian deadlift',
        muscleGroup: 'Legs',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '10',
        loadPrescription: 'Empty bar, test +10 kg',
        steps: [
          'Stand holding the bar at your thighs, feet hip-width, knees soft.',
          'Push your hips straight back; the bar slides down your thighs.',
          'Lower until you feel a strong hamstring stretch (about knee height), back flat.',
          'Squeeze your glutes and stand tall.',
        ],
        cue: 'Close a car door behind you with your hips.',
        avoid: 'Rounding your back, bending the knees into a squat.',
        notes: 'Stop the set if your lower back pulls or rounds.',
      },
      {
        id: 'ex-09-reverse-lunge',
        name: 'Reverse lunge',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '8 each leg',
        loadPrescription: 'Body weight',
        steps: [
          'Stand tall, hands on hips.',
          'Step one foot back and lower your back knee toward the floor.',
          'Front shin stays roughly vertical.',
          'Push through the front heel to return to standing.',
        ],
        cue: 'Take a long enough step back.',
        avoid: 'Short steps, front knee drifting far past toes.',
      },
      {
        id: 'ex-10-glute-bridge',
        name: 'Glute bridge',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '12',
        loadPrescription: 'Body weight',
        steps: [
          'Lie on your back, knees bent, feet flat and hip-width.',
          'Press through your heels and lift your hips.',
          'Stop when shoulders, hips and knees form one line; squeeze glutes for 1 sec.',
          'Lower slowly.',
        ],
        cue: 'Ribs down, squeeze with the glutes.',
        avoid: 'Arching your lower back to get higher.',
      },
      {
        id: 'ex-11-calf-raise',
        name: 'Calf raise',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '15',
        loadPrescription: 'Body weight',
        steps: [
          'Stand tall with one hand on a wall for balance.',
          'Rise onto the balls of your feet as high as you can.',
          'Pause for 1 sec, then lower slowly.',
        ],
        cue: 'Push through your big toe.',
        avoid: 'Bouncing, rolling onto the outside of your feet.',
      },
      {
        id: 'ex-12-dead-bug',
        name: 'Dead bug',
        muscleGroup: 'Core',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '10 each side',
        loadPrescription: 'Body weight',
        steps: [
          'Lie on your back, arms pointing at the ceiling, hips and knees bent to 90 degrees.',
          'Gently press your lower back into the floor.',
          'Slowly lower the opposite arm and leg toward the floor.',
          'Return and switch sides.',
        ],
        cue: 'Lower back stays glued to the floor.',
        avoid: 'Back arching, moving too fast.',
      },
    ],
  },
  {
    id: 'nox-cricket-agility',
    name: 'Cricket Speed & Agility',
    focus: 'Athletic development — explosive jumps, soft landings, quick footwork & shadow batting',
    durationLabel: '20–25 min',
    scheduledDays: [3],
    exercises: [
      {
        id: 'ex-13-dynamic-warmup',
        name: 'Dynamic warm-up',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '5 min',
        targetDurationMin: 5,
        loadPrescription: '5 min',
        steps: [
          'Easy jogging on the spot to raise your heart rate.',
          'Arm circles, leg swings and hip circles.',
          'Finish with a few bodyweight squats.',
        ],
        cue: 'Start easy, build pace gradually.',
      },
      {
        id: 'ex-14-lateral-shuffle',
        name: 'Lateral shuffle',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 3,
        targetReps: '15 sec',
        targetDurationMin: 0.25,
        loadPrescription: 'Rest 60–90 sec',
        steps: [
          'Athletic stance: knees bent, hips low, chest up.',
          'Step sideways without crossing your feet.',
          'Push off your trailing leg; change direction after 15 sec or at a marker.',
        ],
        cue: 'Small, quick steps. Stay low.',
        avoid: 'Standing tall, crossing your feet.',
      },
      {
        id: 'ex-15-broad-jump',
        name: 'Standing broad jump',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '3',
        loadPrescription: 'Explosive · rest 60–90 sec',
        steps: [
          'Feet shoulder-width. Swing your arms back and hinge at the hips.',
          'Explode forward, swinging your arms up.',
          'Land softly on both feet with bent knees; hold the landing for 2 sec.',
        ],
        cue: 'Land quiet.',
        avoid: 'Stiff-legged landings, falling forward.',
      },
      {
        id: 'ex-16-jump-squats',
        name: 'Jump squats',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '5',
        loadPrescription: 'Explosive · soft landing',
        steps: [
          'Squat to a comfortable depth.',
          'Jump straight up explosively.',
          'Land softly and flow into the next squat.',
        ],
        cue: 'Explode up, absorb on the way down.',
        avoid: 'Landing with locked knees.',
      },
      {
        id: 'ex-17-high-knees',
        name: 'High knees',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 2,
        targetReps: '15 sec',
        targetDurationMin: 0.25,
        loadPrescription: 'Fast cadence',
        steps: [
          'Run on the spot on the balls of your feet.',
          'Drive each knee up toward hip height.',
          'Pump your arms quickly.',
        ],
        cue: 'Fast feet, tall posture.',
      },
      {
        id: 'ex-18-shadow-batting',
        name: 'Shadow batting',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '5 min',
        targetDurationMin: 5,
        loadPrescription: '5 min · no ball',
        steps: [
          'No ball: set your stance and take your backlift.',
          'Play your shots slowly first, then at match pace.',
          'Finish each shot balanced and hold the finish for a moment.',
        ],
        cue: 'Balance first, power second.',
        avoid: 'Falling over your front foot.',
      },
    ],
  },
  {
    id: 'nox-upper-b',
    name: 'Upper B — Muscle Growth',
    focus: 'Higher-rep hypertrophy for chest, back thickness, biceps, triceps & rear delts',
    durationLabel: '40–45 min',
    scheduledDays: [4],
    exercises: [
      {
        id: 'ex-19-incline-pushups',
        name: 'Incline push-ups',
        muscleGroup: 'Chest',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '8-12',
        loadPrescription: 'Body weight',
        steps: [
          'Place your hands on a sturdy raised surface (table, bench or stairs), slightly wider than shoulders.',
          'Walk your feet back until your body is one straight line.',
          'Lower your chest to the edge, then press away.',
        ],
        cue: 'The lower the surface, the harder it gets.',
        avoid: 'Hips sagging, neck craning forward.',
      },
      {
        id: 'ex-20-barbell-row-b',
        name: 'Barbell bent-over row',
        muscleGroup: 'Back',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '10-12',
        loadPrescription: 'Same load as Monday',
        steps: [
          'Hinge to about 45 degrees, back flat, bar hanging below your knees.',
          'Pull the bar to your lower ribs.',
          'Squeeze, then lower with control.',
        ],
        cue: "Same technique as Monday's row.",
        avoid: 'Standing up to cheat the weight.',
      },
      {
        id: 'ex-21-backpack-one-arm-row',
        name: 'Backpack one-arm row',
        muscleGroup: 'Back',
        trackingType: 'weighted',
        targetSets: 2,
        targetReps: '10 each',
        loadPrescription: '3–5 kg',
        steps: [
          'Place one hand and the same-side knee on a chair or bench, back flat.',
          'Hold the backpack strap in your free hand, arm hanging straight.',
          'Pull to your hip, elbow tight to the body; lower slowly.',
        ],
        cue: 'Pull the elbow to the ceiling.',
        avoid: 'Twisting your torso.',
      },
      {
        id: 'ex-22-curl-bar-biceps',
        name: 'Curl bar biceps curl',
        muscleGroup: 'Arms',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '10',
        loadPrescription: 'Empty curl bar',
        steps: [
          'Stand tall, hold the bar underhand, shoulder-width.',
          'Pin your elbows to your sides.',
          'Curl to chest height, then lower over 2–3 seconds.',
        ],
        cue: 'Only your forearms move.',
        avoid: 'Swinging your back, elbows drifting forward.',
      },
      {
        id: 'ex-23-close-grip-pushups',
        name: 'Close-grip push-ups',
        muscleGroup: 'Arms',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '4-6',
        loadPrescription: 'Body weight',
        steps: [
          'Hands under your chest, about shoulder-width or slightly narrower.',
          'Keep your elbows tucked close to your ribs.',
          'Lower your chest between your hands, then press up.',
        ],
        cue: 'Elbows brush your sides.',
        avoid: 'Elbows flaring out.',
        notes: 'Too hard? Do them on an incline.',
      },
      {
        id: 'ex-24-reverse-fly',
        name: 'Reverse fly',
        muscleGroup: 'Shoulders',
        trackingType: 'weighted',
        targetSets: 2,
        targetReps: '12-15',
        loadPrescription: 'Light bottles',
        steps: [
          'Hinge forward with a flat back, bottles hanging under your chest, elbows slightly bent.',
          'Raise your arms out to the sides.',
          'Squeeze your shoulder blades, then lower slowly.',
        ],
        cue: 'Think of opening your arms like wings.',
        avoid: 'Using momentum, shrugging.',
      },
    ],
  },
  {
    id: 'nox-lower-b',
    name: 'Lower B — Strength',
    focus: 'Single-leg stability, higher-rep squats & RDLs, glutes, calves & lateral core',
    durationLabel: '40–45 min',
    scheduledDays: [5],
    exercises: [
      {
        id: 'ex-25-bulgarian-split-squat',
        name: 'Bulgarian split squat',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '8 each',
        loadPrescription: 'Body weight',
        steps: [
          'Rest your back foot on a chair or bed behind you; front foot a long step ahead.',
          'Lower straight down until your front thigh is near parallel.',
          'Keep your torso upright.',
          'Push through the front heel to rise. Finish all reps, then switch legs.',
        ],
        cue: 'Drop your back knee straight down.',
        avoid: 'Front foot too close, leaning forward.',
        notes: 'Hold a wall lightly for balance if needed.',
      },
      {
        id: 'ex-26-backpack-squat-b',
        name: 'Backpack squats',
        muscleGroup: 'Legs',
        trackingType: 'weighted',
        targetSets: 3,
        targetReps: '12',
        loadPrescription: '3–5 kg backpack',
        steps: [
          'Same technique as Tuesday: hug backpack to chest, feet shoulder-width.',
          'Sit hips back and down with flat heels and chest tall.',
          'Drive through your whole foot to stand.',
        ],
        cue: 'Spread the floor apart with your feet.',
        avoid: 'Heels lifting, knees caving in, chest dropping.',
      },
      {
        id: 'ex-27-rdl-b',
        name: 'Romanian deadlift',
        muscleGroup: 'Legs',
        trackingType: 'weighted',
        targetSets: 2,
        targetReps: '12',
        loadPrescription: 'Same load as Tuesday',
        steps: [
          'Same technique as Tuesday: hinge hips straight back with knees soft and flat back.',
          'Lower to strong hamstring stretch near knee height, then squeeze glutes to stand tall.',
        ],
        cue: 'Close a car door behind you with your hips.',
        avoid: 'Rounding your back, bending knees into a squat.',
      },
      {
        id: 'ex-28-single-leg-glute-bridge',
        name: 'Single-leg glute bridge',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 2,
        targetReps: '10 each',
        loadPrescription: 'Body weight',
        steps: [
          'Lie on your back, one foot flat, the other leg extended straight.',
          'Press through the planted heel and lift your hips.',
          'Keep your hips level; squeeze at the top, then lower slowly.',
        ],
        cue: 'Hips stay square to the ceiling.',
        avoid: 'Hips twisting or dropping to one side.',
      },
      {
        id: 'ex-29-calf-raises-b',
        name: 'Calf raises',
        muscleGroup: 'Legs',
        trackingType: 'bodyweight',
        targetSets: 3,
        targetReps: '15-20',
        loadPrescription: 'Body weight',
        steps: [
          'Same technique as Tuesday: stand tall with one hand on a wall for balance.',
          'Rise onto balls of feet as high as you can, pause 1 sec, lower slowly.',
        ],
        cue: 'Push through your big toe.',
        avoid: 'Bouncing, rolling onto the outside of your feet.',
      },
      {
        id: 'ex-30-side-plank',
        name: 'Side plank',
        muscleGroup: 'Core',
        trackingType: 'timed',
        targetSets: 2,
        targetReps: '20 sec each',
        targetDurationMin: 0.35,
        loadPrescription: 'Body weight',
        steps: [
          'Lie on your side, elbow directly under your shoulder, feet stacked.',
          'Lift your hips so your body forms a straight line.',
          'Hold, breathing steadily; repeat on the other side.',
        ],
        cue: 'Push the floor away with your forearm.',
        avoid: 'Hips sagging toward the floor.',
      },
    ],
  },
  {
    id: 'nox-batting-mobility',
    name: 'Batting Practice + Mobility',
    focus: 'Cricket skill development — timing, balance, controlled shot execution & recovery mobility',
    durationLabel: '30–40 min',
    scheduledDays: [6],
    exercises: [
      {
        id: 'ex-31-batting-stance',
        name: 'Batting stance and grip',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '10 min',
        targetDurationMin: 10,
        loadPrescription: '10 min drill',
        steps: [
          'Feet about shoulder-width, parallel to the crease; knees soft, weight on the balls of your feet.',
          'Hands close together on the handle: top hand firm, bottom hand lighter.',
          'Head still, eyes level, looking at the bowler.',
          'Take your stance, then reset. Repeat until it feels natural.',
        ],
        cue: 'Still head, relaxed shoulders.',
        avoid: 'Gripping too tightly, head falling away.',
      },
      {
        id: 'ex-32-hanging-ball',
        name: 'Timing and hanging-ball practice',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '10 min',
        targetDurationMin: 10,
        loadPrescription: '10 min drill',
        steps: [
          'Hang a ball from a string at about waist height.',
          'Watch the ball all the way onto the bat.',
          'Play controlled shots with a smooth swing, finishing balanced.',
        ],
        cue: 'Hit it clean, not hard.',
        avoid: 'Swinging wildly, losing balance.',
      },
      {
        id: 'ex-33-footwork',
        name: 'Footwork',
        muscleGroup: 'Cardio',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '5 min',
        targetDurationMin: 5,
        loadPrescription: '5 min drill',
        steps: [
          'Front foot: stride toward the ball, head over your front knee.',
          'Back foot: step back and across, weight over the ball.',
          'Return to your stance after every shot.',
        ],
        cue: 'Move your feet first, then play the shot.',
        avoid: 'Reaching with the bat instead of moving.',
      },
      {
        id: 'ex-34-mobility',
        name: 'Mobility',
        muscleGroup: 'Core',
        trackingType: 'timed',
        targetSets: 1,
        targetReps: '5 min',
        targetDurationMin: 5,
        loadPrescription: '5 min cooldown',
        steps: [
          'Shoulder and hip circles.',
          'Gentle hamstring and quad stretches, about 30 sec each.',
          'Easy spinal twists, breathing slowly.',
        ],
        cue: 'Stretch to mild tension only.',
        avoid: 'Forcing a stretch or bouncing.',
      },
    ],
  },
];

function makeWeightedSets(count: number, weight: number, reps: number) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `s-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    weight,
    reps,
    completed: true,
  }));
}

function makeBwSets(count: number, reps: number) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `bw-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    reps,
    completed: true,
  }));
}

function makeTimedSets(count: number, durationMin: number) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `tm-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    durationMin,
    completed: true,
  }));
}

export function buildStarterSessions(): WorkoutSession[] {
  // 2 weeks of clean, realistic starter sessions following the NOX 12-week plan
  const schedule: Array<{
    daysAgo: number;
    split: 'upper-a' | 'lower-a' | 'agility' | 'upper-b' | 'lower-b' | 'batting';
    week: 1 | 2;
    rpe: number;
    duration: number;
    notes: string;
  }> = [
    { daysAgo: 13, split: 'upper-a', week: 1, rpe: 7, duration: 42, notes: 'Empty bar floor press felt steady; kept 2-3 reps in tank.' },
    { daysAgo: 12, split: 'lower-a', week: 1, rpe: 7.5, duration: 44, notes: '3 kg backpack squats clean; strong hamstring stretch on RDL.' },
    { daysAgo: 11, split: 'agility', week: 1, rpe: 7, duration: 22, notes: 'Focused on quiet landings on broad jumps.' },
    { daysAgo: 10, split: 'upper-b', week: 1, rpe: 7.5, duration: 43, notes: 'Controlled 3s eccentric on curl bar biceps curl.' },
    { daysAgo: 9, split: 'lower-b', week: 1, rpe: 8, duration: 45, notes: 'Bulgarian split squats challenged balance on left leg.' },
    { daysAgo: 8, split: 'batting', week: 1, rpe: 6.5, duration: 34, notes: 'Clean contact on hanging ball; head stayed still.' },
    { daysAgo: 6, split: 'upper-a', week: 2, rpe: 7.5, duration: 43, notes: 'Hit 3x6 clean push-ups; tested +5 kg on bent-over row.' },
    { daysAgo: 5, split: 'lower-a', week: 2, rpe: 7.5, duration: 44, notes: 'Moved backpack up to 5 kg; dead bugs stayed flat-backed.' },
    { daysAgo: 4, split: 'agility', week: 2, rpe: 7, duration: 24, notes: 'Quicker lateral shuffle direction changes.' },
    { daysAgo: 3, split: 'upper-b', week: 2, rpe: 8, duration: 44, notes: 'Hit 3x11 incline push-ups; close-grip push-ups still tough on set 2.' },
    { daysAgo: 2, split: 'lower-b', week: 2, rpe: 8, duration: 45, notes: 'Smoother Bulgarian split squat depth; calves felt strong.' },
    { daysAgo: 1, split: 'batting', week: 2, rpe: 6.5, duration: 35, notes: 'Sharp front-foot stride; shoulder mobility felt looser.' },
  ];

  return schedule.map((item, idx) => {
    const date = isoDaysAgo(item.daysAgo);
    const createdAt = new Date(date + 'T17:30:00').toISOString();
    const bump = item.week === 2 ? 1 : 0;

    if (item.split === 'upper-a') {
      return {
        id: `sess-nox-${idx}`,
        date,
        createdAt,
        splitId: 'nox-upper-a',
        splitName: 'Upper A — Strength',
        durationMin: item.duration,
        rpe: item.rpe,
        notes: item.notes,
        entries: [
          { exerciseId: 'ex-01-pushups', exerciseName: 'Push-ups', muscleGroup: 'Chest', trackingType: 'bodyweight', sets: makeBwSets(3, 5 + bump) },
          { exerciseId: 'ex-02-floor-press', exerciseName: 'Barbell floor press', muscleGroup: 'Chest', trackingType: 'weighted', sets: makeWeightedSets(3, 10, 8 + bump) },
          { exerciseId: 'ex-03-bent-over-row', exerciseName: 'Bent-over row', muscleGroup: 'Back', trackingType: 'weighted', sets: makeWeightedSets(3, 10 + bump * 5, 10) },
          { exerciseId: 'ex-04-pike-pushups', exerciseName: 'Pike push-ups', muscleGroup: 'Shoulders', trackingType: 'bodyweight', sets: makeBwSets(2, 6 + bump) },
          { exerciseId: 'ex-05-lateral-raises', exerciseName: 'Lateral raises', muscleGroup: 'Shoulders', trackingType: 'weighted', sets: makeWeightedSets(2, 2, 13 + bump) },
          { exerciseId: 'ex-06-plank', exerciseName: 'Plank', muscleGroup: 'Core', trackingType: 'timed', sets: makeTimedSets(2, 0.5) },
        ],
      };
    }

    if (item.split === 'lower-a') {
      return {
        id: `sess-nox-${idx}`,
        date,
        createdAt,
        splitId: 'nox-lower-a',
        splitName: 'Lower A — Strength',
        durationMin: item.duration,
        rpe: item.rpe,
        notes: item.notes,
        entries: [
          { exerciseId: 'ex-07-backpack-squat', exerciseName: 'Backpack squat', muscleGroup: 'Legs', trackingType: 'weighted', sets: makeWeightedSets(3, 3 + bump * 2, 10) },
          { exerciseId: 'ex-08-rdl', exerciseName: 'Romanian deadlift', muscleGroup: 'Legs', trackingType: 'weighted', sets: makeWeightedSets(3, 10 + bump * 5, 10) },
          { exerciseId: 'ex-09-reverse-lunge', exerciseName: 'Reverse lunge', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(2, 8) },
          { exerciseId: 'ex-10-glute-bridge', exerciseName: 'Glute bridge', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(3, 12) },
          { exerciseId: 'ex-11-calf-raise', exerciseName: 'Calf raise', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(3, 15) },
          { exerciseId: 'ex-12-dead-bug', exerciseName: 'Dead bug', muscleGroup: 'Core', trackingType: 'bodyweight', sets: makeBwSets(2, 10) },
        ],
      };
    }

    if (item.split === 'agility') {
      return {
        id: `sess-nox-${idx}`,
        date,
        createdAt,
        splitId: 'nox-cricket-agility',
        splitName: 'Cricket Speed & Agility',
        durationMin: item.duration,
        rpe: item.rpe,
        notes: item.notes,
        entries: [
          { exerciseId: 'ex-13-dynamic-warmup', exerciseName: 'Dynamic warm-up', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(1, 5) },
          { exerciseId: 'ex-14-lateral-shuffle', exerciseName: 'Lateral shuffle', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(3, 0.25) },
          { exerciseId: 'ex-15-broad-jump', exerciseName: 'Standing broad jump', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(3, 3) },
          { exerciseId: 'ex-16-jump-squats', exerciseName: 'Jump squats', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(2, 5) },
          { exerciseId: 'ex-17-high-knees', exerciseName: 'High knees', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(2, 0.25) },
          { exerciseId: 'ex-18-shadow-batting', exerciseName: 'Shadow batting', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(1, 5) },
        ],
      };
    }

    if (item.split === 'upper-b') {
      return {
        id: `sess-nox-${idx}`,
        date,
        createdAt,
        splitId: 'nox-upper-b',
        splitName: 'Upper B — Muscle Growth',
        durationMin: item.duration,
        rpe: item.rpe,
        notes: item.notes,
        entries: [
          { exerciseId: 'ex-19-incline-pushups', exerciseName: 'Incline push-ups', muscleGroup: 'Chest', trackingType: 'bodyweight', sets: makeBwSets(3, 10 + bump) },
          { exerciseId: 'ex-20-barbell-row-b', exerciseName: 'Barbell bent-over row', muscleGroup: 'Back', trackingType: 'weighted', sets: makeWeightedSets(3, 10 + bump * 5, 10 + bump) },
          { exerciseId: 'ex-21-backpack-one-arm-row', exerciseName: 'Backpack one-arm row', muscleGroup: 'Back', trackingType: 'weighted', sets: makeWeightedSets(2, 4 + bump, 10) },
          { exerciseId: 'ex-22-curl-bar-biceps', exerciseName: 'Curl bar biceps curl', muscleGroup: 'Arms', trackingType: 'weighted', sets: makeWeightedSets(3, 7.5, 10) },
          { exerciseId: 'ex-23-close-grip-pushups', exerciseName: 'Close-grip push-ups', muscleGroup: 'Arms', trackingType: 'bodyweight', sets: makeBwSets(2, 4 + bump) },
          { exerciseId: 'ex-24-reverse-fly', exerciseName: 'Reverse fly', muscleGroup: 'Shoulders', trackingType: 'weighted', sets: makeWeightedSets(2, 2, 13 + bump) },
        ],
      };
    }

    if (item.split === 'lower-b') {
      return {
        id: `sess-nox-${idx}`,
        date,
        createdAt,
        splitId: 'nox-lower-b',
        splitName: 'Lower B — Strength',
        durationMin: item.duration,
        rpe: item.rpe,
        notes: item.notes,
        entries: [
          { exerciseId: 'ex-25-bulgarian-split-squat', exerciseName: 'Bulgarian split squat', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(3, 8) },
          { exerciseId: 'ex-26-backpack-squat-b', exerciseName: 'Backpack squats', muscleGroup: 'Legs', trackingType: 'weighted', sets: makeWeightedSets(3, 4 + bump, 12) },
          { exerciseId: 'ex-27-rdl-b', exerciseName: 'Romanian deadlift', muscleGroup: 'Legs', trackingType: 'weighted', sets: makeWeightedSets(2, 10 + bump * 5, 12) },
          { exerciseId: 'ex-28-single-leg-glute-bridge', exerciseName: 'Single-leg glute bridge', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(2, 10) },
          { exerciseId: 'ex-29-calf-raises-b', exerciseName: 'Calf raises', muscleGroup: 'Legs', trackingType: 'bodyweight', sets: makeBwSets(3, 16 + bump * 2) },
          { exerciseId: 'ex-30-side-plank', exerciseName: 'Side plank', muscleGroup: 'Core', trackingType: 'timed', sets: makeTimedSets(2, 0.35) },
        ],
      };
    }

    return {
      id: `sess-nox-${idx}`,
      date,
      createdAt,
      splitId: 'nox-batting-mobility',
      splitName: 'Batting Practice + Mobility',
      durationMin: item.duration,
      rpe: item.rpe,
      notes: item.notes,
      entries: [
        { exerciseId: 'ex-31-batting-stance', exerciseName: 'Batting stance and grip', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(1, 10) },
        { exerciseId: 'ex-32-hanging-ball', exerciseName: 'Timing and hanging-ball practice', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(1, 10) },
        { exerciseId: 'ex-33-footwork', exerciseName: 'Footwork', muscleGroup: 'Cardio', trackingType: 'timed', sets: makeTimedSets(1, 5) },
        { exerciseId: 'ex-34-mobility', exerciseName: 'Mobility', muscleGroup: 'Core', trackingType: 'timed', sets: makeTimedSets(1, 5) },
      ],
    };
  });
}

export const STARTER_GOAL_NOTES: GoalNote[] = [
  {
    id: 'goal-nox-12wk',
    title: 'Complete all 12 weeks of the NOX Athlete Programme',
    noteBody:
      'Discipline over emotion. Follow Mon–Sat sessions consistently, leave 2–3 reps in the tank, and respect Sunday as full recovery.',
    category: 'Consistency',
    targetValue: 12,
    currentValue: 2,
    unit: 'weeks',
    deadline: isoDaysAgo(-70),
    completed: false,
    pinned: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'goal-nox-protein',
    title: 'Hit 75 g daily protein & 0.1–0.25 kg/wk lean gain',
    noteBody:
      'Prioritize dal & rice, soy chunks, roasted chana & peanuts, milk & curd, eggs whenever available, and extra roti/rice. Eat smaller frequent meals if full quickly.',
    category: 'Volume',
    targetValue: 75,
    currentValue: 65,
    unit: 'g/day',
    deadline: isoDaysAgo(-30),
    completed: false,
    pinned: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'goal-nox-row-rdl',
    title: 'Progress Bent-over Row & RDL cleanly to +10 kg',
    noteBody:
      'Hit top of rep range on every set with flat back and zero momentum before adding weight. Never add weight out of impatience.',
    category: 'Strength',
    targetValue: 20,
    currentValue: 15,
    unit: 'kg',
    deadline: isoDaysAgo(-45),
    completed: false,
    pinned: false,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'goal-nox-batting',
    title: 'Sharpen tennis-cricket timing, footwork & balance',
    noteBody:
      'Keep head still and eyes level on hanging-ball drills. Move feet first before playing the shot—hit it clean, not hard.',
    category: 'Technique',
    targetValue: 12,
    currentValue: 2,
    unit: 'sessions',
    deadline: isoDaysAgo(-70),
    completed: false,
    pinned: false,
    updatedAt: new Date().toISOString(),
  },
];

export const STARTER_ALARMS: WorkoutAlarm[] = [
  {
    id: 'alarm-strength',
    label: 'NOX Strength Training',
    time: '07:00',
    daysOfWeek: [1, 2, 4, 5],
    enabled: false,
    soundId: 'horizon',
    splitId: 'nox-upper-a',
    snoozeMin: 10,
  },
  {
    id: 'alarm-cricket',
    label: 'Cricket Agility & Batting',
    time: '07:30',
    daysOfWeek: [3, 6],
    enabled: false,
    soundId: 'ascent',
    splitId: 'nox-cricket-agility',
    snoozeMin: 10,
  },
];

export function createInitialState(): NoxFormState {
  return {
    profile: {
      displayName: 'Athlete',
      trainingFocus: 'NOX 12-Week Programme · Muscle Growth + Tennis Cricket',
      weightUnit: 'kg',
      weeklySessionTarget: 6,
    },
    splits: STARTER_SPLITS,
    sessions: buildStarterSessions(),
    goalNotes: STARTER_GOAL_NOTES,
    alarms: STARTER_ALARMS,
    defaultAlarmSoundId: 'horizon',
    customSounds: [],
    noxReport: null,
    noxChat: [
      {
        id: 'nox-welcome',
        role: 'assistant',
        content:
          "Your NOX 12-Week Muscle Growth + Tennis Cricket programme is loaded (Mon Upper A through Sat Batting + Mobility, with Sunday full recovery). Run an Automatic Gap Audit above to check your progression, form cues, and recovery pacing—or ask me anything about your sessions.",
        timestamp: new Date().toISOString(),
      },
    ],
    isSampleData: true,
  };
}
