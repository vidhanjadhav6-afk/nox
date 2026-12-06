import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BellRing, Clock, Play, Volume2, X } from 'lucide-react';
import { CustomSoundMeta, WorkoutAlarm } from '../types/workout';
import { BUILT_IN_SOUNDS, alarmSoundEngine } from '../lib/audioEngine';

interface AlarmRingingModalProps {
  alarm: WorkoutAlarm | null;
  splitName?: string;
  customSounds: CustomSoundMeta[];
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
  onStartWorkout: (splitId?: string) => void;
}

export const AlarmRingingModal: React.FC<AlarmRingingModalProps> = ({
  alarm,
  splitName,
  customSounds,
  onDismiss,
  onSnooze,
  onStartWorkout,
}) => {
  const [clockText, setClockText] = useState('');

  useEffect(() => {
    if (!alarm) return;
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateClock();
    const t = window.setInterval(updateClock, 1000);
    alarmSoundEngine.play(alarm.soundId, true);

    return () => {
      window.clearInterval(t);
      alarmSoundEngine.stop();
    };
  }, [alarm]);

  const soundName = alarm
    ? BUILT_IN_SOUNDS.find((s) => s.id === alarm.soundId)?.name ||
      customSounds.find((s) => s.id === alarm.soundId)?.name ||
      'One UI Horizon'
    : '';

  return (
    <AnimatePresence>
      {alarm && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Workout Alarm Ringing"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#05060A]/85 backdrop-blur-2xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-md oneui-sheet rounded-[32px] p-8 text-center space-y-6"
          >
            <div className="mx-auto w-16 h-16 rounded-[24px] bg-[#3B82F6]/20 border border-[#60A5FA]/40 flex items-center justify-center text-[#60A5FA]">
              <BellRing className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <div className="font-mono tabular-nums text-5xl font-semibold tracking-tight text-white">
                {clockText || alarm.time}
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                {alarm.label || 'Workout Alarm'}
              </h2>
              <p className="text-sm text-[#929CB0]">
                {splitName ? `Scheduled: ${splitName}` : 'Time to begin your training session'}
              </p>
              <div className="pt-1 flex items-center justify-center gap-1.5 text-xs text-[#93C5FD]">
                <Volume2 className="w-3.5 h-3.5" />
                <span>Playing: {soundName}</span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  alarmSoundEngine.stop();
                  onStartWorkout(alarm.splitId);
                }}
                className="w-full h-12 rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Workout Session
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    alarmSoundEngine.stop();
                    onSnooze(alarm.snoozeMin || 10);
                  }}
                  className="h-12 rounded-[18px] bg-white/[0.08] hover:bg-white/[0.14] text-[#E2E8F0] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Clock className="w-4 h-4" />
                  Snooze {alarm.snoozeMin || 10}m
                </button>
                <button
                  type="button"
                  onClick={() => {
                    alarmSoundEngine.stop();
                    onDismiss();
                  }}
                  className="h-12 rounded-[18px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-[#BAC4D6] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                >
                  <X className="w-4 h-4" />
                  Dismiss
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
