import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { NoxAuditReport, NoxChatMessage, NoxFormState } from '../types/workout';
import { buildNoxContextPayload } from '../lib/analytics';

interface NoxViewProps {
  appState: NoxFormState;
  onUpdateReport: (report: NoxAuditReport) => void;
  onAppendChat: (messages: NoxChatMessage[]) => void;
  onClearChat: () => void;
}

const SUGGESTED_PROMPTS = [
  'What muscle groups am I lacking right now?',
  'How should I adjust my next workout session?',
  'Am I on pace for my Profile goal notes?',
];

export const NoxView: React.FC<NoxViewProps> = ({
  appState,
  onUpdateReport,
  onAppendChat,
  onClearChat,
}) => {
  const [mobilePane, setMobilePane] = useState<'audit' | 'chat'>('audit');
  const [analyzing, setAnalyzing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [appState.noxChat, chatLoading]);

  const runGapAudit = async () => {
    setMobilePane('audit');
    setAnalyzing(true);
    setAuditError(null);
    try {
      const trainingContext = buildNoxContextPayload(appState);
      const res = await fetch('/api/nox/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trainingContext }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.report) {
        throw new Error(data.error || 'Nox could not complete the training audit.');
      }
      onUpdateReport(data.report as NoxAuditReport);
    } catch (err: unknown) {
      setAuditError(
        err instanceof Error ? err.message : 'Unable to reach Nox AI right now.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const sendChatMessage = async (rawMessage: string) => {
    const text = rawMessage.trim();
    if (!text || chatLoading) return;

    setChatError(null);
    setChatInput('');
    const userMsg: NoxChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    onAppendChat([userMsg]);
    setChatLoading(true);

    try {
      const trainingContext = buildNoxContextPayload(appState);
      const history = [...appState.noxChat, userMsg].slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/nox/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: history.slice(0, -1),
          trainingContext,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Nox did not respond.');
      }

      const botMsg: NoxChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      };
      onAppendChat([botMsg]);
    } catch (err: unknown) {
      setChatError(
        err instanceof Error ? err.message : 'Failed to send message to Nox.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendChatMessage(chatInput);
  };

  const report = appState.noxReport;

  const priorityColor = (priority: string) => {
    if (priority === 'High Priority') return 'text-[#FCA5A5]';
    if (priority === 'Moderate') return 'text-[#FCD34D]';
    return 'text-[#93C5FD]';
  };

  const goalStatusColor = (status: string) => {
    if (status === 'On Track') return 'text-[#4ADE80]';
    if (status === 'Needs Push') return 'text-[#FCD34D]';
    return 'text-[#FCA5A5]';
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#93C5FD]">AI Performance Diagnostics</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F6FA]">
            Nox Training Coach
          </h1>
          <p className="text-sm text-[#929CB0]">
            Grounded in your personal splits, {appState.sessions.length} logged sessions, and{' '}
            {appState.goalNotes.length} Profile goal notes.
          </p>
        </div>

        <button
          type="button"
          disabled={analyzing}
          onClick={runGapAudit}
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-[20px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.98] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 shadow-lg shadow-[#3B82F6]/25"
        >
          <RefreshCw className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
          {analyzing
            ? 'Nox is Analyzing...'
            : report
            ? 'Refresh Gap Audit'
            : 'Analyze My Training'}
        </button>
      </section>

      {/* Mobile Segmented Switcher: Gap Audit vs Ask Nox Chat */}
      <div className="lg:hidden grid grid-cols-2 gap-1 p-1.5 rounded-[24px] liquid-glass-dock">
        <button
          type="button"
          onClick={() => setMobilePane('audit')}
          className={`min-h-[44px] rounded-[18px] text-sm font-medium transition-all ${
            mobilePane === 'audit'
              ? 'liquid-glass-active text-white'
              : 'text-[#929CB0] hover:text-white'
          }`}
        >
          Gap Audit
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('chat')}
          className={`min-h-[44px] rounded-[18px] text-sm font-medium transition-all ${
            mobilePane === 'chat'
              ? 'liquid-glass-active text-white'
              : 'text-[#929CB0] hover:text-white'
          }`}
        >
          Ask Nox Chat
        </button>
      </div>

      {/* Main Split: Left Automatic Gap Analysis + Right Interactive Chat */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Automatic Gap Analysis */}
        <div
          className={`lg:col-span-7 space-y-6 ${
            mobilePane === 'audit' ? 'block' : 'hidden lg:block'
          }`}
        >
          {auditError && (
            <div
              role="alert"
              className="oneui-glass rounded-[24px] p-5 border-[#EF4444]/35 flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-[#FCA5A5] shrink-0 mt-0.5" />
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-[#FCA5A5]">Nox Audit Unavailable</p>
                <p className="text-xs text-[#D6DCE8] leading-relaxed">{auditError}</p>
                <button
                  type="button"
                  onClick={runGapAudit}
                  className="text-xs font-semibold text-[#93C5FD] hover:text-white"
                >
                  Retry Analysis
                </button>
              </div>
            </div>
          )}

          {analyzing && (
            <div className="oneui-glass rounded-[28px] p-6 sm:p-7 space-y-5">
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-white/[0.08]" />
                <div className="h-7 w-3/4 rounded bg-white/[0.1]" />
                <div className="h-4 w-full rounded bg-white/[0.06]" />
                <div className="h-4 w-5/6 rounded bg-white/[0.06]" />
              </div>
              <div className="border-t border-white/[0.07] pt-5 space-y-3">
                <div className="h-4 w-44 rounded bg-white/[0.08]" />
                <div className="h-14 w-full rounded-[16px] bg-white/[0.05]" />
                <div className="h-14 w-full rounded-[16px] bg-white/[0.05]" />
              </div>
            </div>
          )}

          {!analyzing && !report && (
            <div className="oneui-glass rounded-[28px] p-8 sm:p-10 space-y-5">
              <div className="w-12 h-12 rounded-[18px] bg-[#3B82F6]/20 border border-[#60A5FA]/35 flex items-center justify-center text-[#93C5FD]">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div className="space-y-2 max-w-xl">
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  Pinpoint What You&apos;re Lacking &amp; How to Improve
                </h2>
                <p className="text-sm text-[#929CB0] leading-relaxed">
                  Click <strong className="text-[#F4F6FA]">Analyze My Training</strong> to have
                  Nox inspect your recent training volume, exercise load progression, RPE fatigue
                  patterns, undertrained muscle groups, and written Profile goal notes.
                </p>
              </div>
              <button
                type="button"
                onClick={runGapAudit}
                className="min-h-[44px] px-5 rounded-[18px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-sm font-semibold text-[#F4F6FA]"
              >
                Run Automatic Gap Audit
              </button>
            </div>
          )}

          {!analyzing && report && (
            <>
              {/* Executive Summary */}
              <div className="oneui-glass rounded-[28px] p-6 sm:p-7 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#93C5FD]">
                    Readiness: {report.readinessLabel}
                  </span>
                  <span className="font-mono tabular-nums text-[#929CB0]">
                    Updated{' '}
                    {new Date(report.generatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#F4F6FA]">
                  {report.headline}
                </h2>
                <p className="text-sm text-[#BAC4D6] leading-relaxed">
                  {report.executiveSummary}
                </p>
              </div>

              {/* What You're Lacking */}
              <div className="oneui-glass rounded-[28px] p-5 sm:p-7 space-y-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                    What You&apos;re Lacking
                  </h3>
                  <p className="text-xs text-[#929CB0] mt-0.5">
                    Specific blind spots identified directly from your logged sessions
                  </p>
                </div>

                <div className="divide-y divide-white/[0.07]">
                  {report.lackingAreas.map((item, idx) => (
                    <div key={idx} className="py-4 first:pt-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#F4F6FA]">
                          {String(idx + 1).padStart(2, '0')}. {item.area}
                        </h4>
                        <span
                          className={`text-xs font-semibold ${priorityColor(item.priority)}`}
                        >
                          {item.priority}
                        </span>
                      </div>
                      <p className="text-xs text-[#D6DCE8] leading-relaxed">
                        <span className="text-[#929CB0]">Evidence:</span> {item.evidence}
                      </p>
                      <p className="text-xs text-[#929CB0] leading-relaxed">
                        <span className="text-[#BAC4D6]">Impact:</span> {item.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Improvements Needed for Upcoming Sessions */}
              <div className="oneui-glass rounded-[28px] p-5 sm:p-7 space-y-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F4F6FA]">
                    Improvements for Your Next Sessions
                  </h3>
                  <p className="text-xs text-[#929CB0] mt-0.5">
                    Concrete training adjustments tailored to your personal plan splits
                  </p>
                </div>

                <div className="divide-y divide-white/[0.07]">
                  {report.sessionImprovements.map((imp, idx) => (
                    <div key={idx} className="py-4 first:pt-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#F4F6FA]">
                          {imp.title}
                        </h4>
                        <span className="text-xs text-[#93C5FD]">{imp.targetSplit}</span>
                      </div>
                      <p className="text-xs text-[#D6DCE8] leading-relaxed">{imp.action}</p>
                      <p className="text-xs text-[#4ADE80] leading-relaxed">
                        Expected outcome: {imp.expectedOutcome}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Goal Notes Readiness Check */}
              {report.goalCheck && report.goalCheck.length > 0 && (
                <div className="oneui-glass rounded-[28px] p-5 sm:p-7 space-y-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#93C5FD]" />
                    <h3 className="font-display text-lg font-semibold text-[#F4F6FA]">
                      Goal Notes Pacing Check
                    </h3>
                  </div>
                  <div className="divide-y divide-white/[0.07]">
                    {report.goalCheck.map((g, idx) => (
                      <div key={idx} className="py-3.5 first:pt-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[#F4F6FA]">
                            {g.goalTitle}
                          </span>
                          <span className={`text-xs font-semibold ${goalStatusColor(g.status)}`}>
                            {g.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#929CB0] leading-relaxed">
                          {g.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Interactive Nox Chat */}
        <div
          className={`lg:col-span-5 oneui-glass rounded-[28px] flex-col h-[calc(100dvh-295px)] min-h-[420px] lg:h-[600px] lg:sticky lg:top-24 overflow-hidden ${
            mobilePane === 'chat' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F6FA]">Ask Nox</h2>
              <p className="text-xs text-[#929CB0]">
                Live coaching chat with your full workout context
              </p>
            </div>
            {appState.noxChat.length > 1 && (
              <button
                type="button"
                onClick={onClearChat}
                aria-label="Clear chat history"
                className="min-h-[44px] min-w-[44px] rounded-[14px] hover:bg-white/[0.08] text-[#929CB0] hover:text-white flex items-center justify-center active:scale-[0.95] transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div
            ref={chatScrollRef}
            className="flex-1 overflow-y-auto scroll-touch px-4 sm:px-5 py-4 space-y-4"
          >
            {appState.noxChat.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-[20px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#3B82F6] text-white rounded-br-[6px]'
                      : 'bg-white/[0.06] border border-white/[0.08] text-[#E2E8F0] rounded-bl-[6px]'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex items-start">
                <div className="rounded-[20px] rounded-bl-[6px] px-4 py-3 bg-white/[0.06] border border-white/[0.08] text-xs text-[#929CB0]">
                  Nox is reviewing your training logs...
                </div>
              </div>
            )}

            {chatError && (
              <div className="text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-[14px] px-3.5 py-2.5">
                {chatError}
              </div>
            )}
          </div>

          {/* Quick Prompt Buttons */}
          <div className="px-4 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {SUGGESTED_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={chatLoading}
                onClick={() => sendChatMessage(q)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-[14px] bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.97] border border-white/[0.08] text-xs text-[#BAC4D6] hover:text-white transition-all whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleChatSubmit}
            className="p-3.5 sm:p-4 border-t border-white/[0.08] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask Nox about form, plateaus, splits..."
              className="flex-1 h-11 px-4 rounded-[18px] bg-white/[0.06] border border-white/[0.1] text-base sm:text-sm text-[#F4F6FA] placeholder:text-[#7A8499] focus:outline-none focus:border-[#60A5FA]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send message to Nox"
              className="min-h-[44px] min-w-[44px] rounded-[18px] bg-[#3B82F6] hover:bg-[#2563EB] active:scale-[0.95] disabled:opacity-40 text-white flex items-center justify-center transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
