import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  ClipboardList,
  Settings,
  User,
} from 'lucide-react';
import { AppTab } from '../types/workout';

interface TopBarAndNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  displayName: string;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  enabledAlarmsCount: number;
  activeGoalsCount: number;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'today', label: 'Today', icon: Activity },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'plan', label: 'Plan', icon: ClipboardList },
  { id: 'nox', label: 'Nox AI', icon: BrainCircuit },
];

export const TopBarAndNav: React.FC<TopBarAndNavProps> = ({
  activeTab,
  onSelectTab,
  displayName,
  onOpenProfile,
  onOpenSettings,
  enabledAlarmsCount,
  activeGoalsCount,
}) => {
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <>
      <header className="sticky top-0 z-30 w-full pt-safe backdrop-blur-2xl bg-[#07080B]/75 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-20 flex items-center justify-between gap-3 sm:gap-8">
          {/* Top-Left Zone: Profile Trigger (+ Brand on Desktop) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={`Open Profile and Goal Notes (${activeGoalsCount} active goals)`}
              title="Profile & Goal Notes"
              className="liquid-glass-btn min-h-[44px] min-w-[44px] px-2 sm:px-2.5 rounded-[18px] flex items-center justify-center gap-2 text-[#F4F6FA] active:scale-[0.95] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              <span className="w-7 h-7 rounded-full bg-[#3B82F6]/25 border border-[#60A5FA]/35 flex items-center justify-center text-xs font-semibold text-[#93C5FD]">
                {initials || <User className="w-4 h-4" />}
              </span>
              <span className="hidden sm:inline text-xs font-medium text-[#D6DCE8] pr-1 whitespace-nowrap">
                Profile
              </span>
            </button>

            <span className="hidden md:inline font-display text-xl font-semibold tracking-tight text-[#F4F6FA] whitespace-nowrap shrink-0">
              NoxForm
            </span>
          </div>

          {/* Mobile Centered Brand Wordmark */}
          <span className="md:hidden font-display text-lg font-semibold tracking-tight text-[#F4F6FA] whitespace-nowrap truncate">
            NoxForm
          </span>

          {/* Center Zone (Desktop): Semi-Round Liquid Glass Navigation Dock */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 p-1.5 rounded-[28px] liquid-glass-dock"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative min-h-[42px] px-5 rounded-[22px] flex items-center gap-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                    isActive ? 'text-white' : 'text-[#929CB0] hover:text-[#E2E8F0]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktop-liquid-nav"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-[22px] liquid-glass-active"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Top-Right Zone: Settings Option (Alarms & Custom Sounds) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={`Open Settings and Workout Alarms (${enabledAlarmsCount} active)`}
              title="Settings, Alarms & Notification Sounds"
              className="liquid-glass-btn min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-[18px] flex items-center justify-center gap-2 text-[#F4F6FA] active:scale-[0.95] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
            >
              <Settings className="w-[18px] h-[18px] text-[#D6DCE8]" />
              <span className="hidden sm:inline text-xs font-medium text-[#D6DCE8] whitespace-nowrap">
                Settings
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Semi-Round Liquid Glass Thumb Dock (Safe-Area Aware, <15% Sticky Cap) */}
      <nav
        aria-label="Mobile Navigation"
        style={{ bottom: 'max(10px, env(safe-area-inset-bottom))' }}
        className="md:hidden fixed left-3 right-3 z-40 rounded-[28px] liquid-glass-dock p-1.5"
      >
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-[48px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 active:scale-[0.96] transition-transform duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] ${
                  isActive ? 'text-white' : 'text-[#8E98AB]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-liquid-nav"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[22px] liquid-glass-active"
                  />
                )}
                <Icon className="relative z-10 w-[19px] h-[19px]" />
                <span className="relative z-10 text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
