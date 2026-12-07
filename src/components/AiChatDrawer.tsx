import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, TrendingUp, X } from 'lucide-react';
import type { FilterState, ForecastMetric, HospitalDatasets } from '../types/hospital';
import { buildChatDataContext } from '../utils/chatDataEngine';

export interface ForecastActionPayload {
  horizonDays: number;
  metric: ForecastMetric;
  department: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  forecastAction?: ForecastActionPayload | null;
}

interface AiChatDrawerProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  datasets: HospitalDatasets;
  filters: FilterState;
  onApplyForecastAction: (action: ForecastActionPayload) => void;
  onJumpToForecast: () => void;
}

const SUGGESTED_PROMPTS = [
  'Which department has the longest average wait times?',
  'Forecast admissions for the next 2 weeks',
  'Why does weekend efficiency drop compared to weekdays?',
  'What is our current bed occupancy rate and spike count?',
];

function renderFormattedLine(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-[#00A795]">•</span>
              <div>{renderFormattedLine(trimmed.slice(2))}</div>
            </div>
          );
        }
        return <p key={i}>{renderFormattedLine(trimmed)}</p>;
      })}
    </div>
  );
}

export function AiChatDrawer({
  isOpen,
  onToggleOpen,
  datasets,
  filters,
  onApplyForecastAction,
  onJumpToForecast,
}: AiChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        `Connected to **${datasets.quality.admissionsRows.toLocaleString()} patient arrivals**, **${datasets.quality.dailyOpsRows.toLocaleString()} daily department logs**, and **${datasets.quality.staffRosterRows} rostered staff** (${datasets.quality.dateMin} to ${datasets.quality.dateMax}). Ask any operational question or request a 7–30 day forecast.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const dataContext = buildChatDataContext(datasets, filters, trimmed);
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory
            .filter((m) => m.id !== 'welcome')
            .slice(-8)
            .map((m) => ({ role: m.role, content: m.content })),
          dataContext,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to reach operations AI analyst.');
      }

      const forecastAction = (payload.forecastAction || null) as ForecastActionPayload | null;
      if (forecastAction) {
        onApplyForecastAction(forecastAction);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: payload.reply,
          forecastAction,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Encountered an error querying the hospital analytics model.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => onToggleOpen(true)}
        className="no-print fixed right-6 bottom-6 z-40 flex items-center gap-3 rounded-md bg-[#0A2E36] px-4 py-3 text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-[#02808F]"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00A795] text-[#0A2E36]">
          <Bot className="h-4 w-4" />
        </div>
        <span className="text-xs font-semibold tracking-wide">Ask AI Analyst</span>
      </button>
    );
  }

  return (
    <aside className="no-print fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-[#02808F]/30 bg-[#0A2E36] text-white shadow-2xl sm:w-[400px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00A795] text-[#0A2E36]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">Operations AI Analyst</div>
            <div className="font-mono-data text-[10px] text-[#00A795]">
              GROUNDED IN {datasets.quality.admissionsRows + datasets.quality.dailyOpsRows} LOGS
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleOpen(false)}
          className="rounded-md p-1.5 text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Collapse AI analyst panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Suggested Prompts */}
      <div className="border-b border-white/10 px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold tracking-wider text-white/60 uppercase">
          Quick Queries
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => sendMessage(q)}
              className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-left text-[11px] text-white/90 transition-colors hover:border-[#00A795] hover:bg-[#02808F]/40 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] rounded-md px-3.5 py-2.5 ${
                msg.role === 'user'
                  ? 'bg-[#02808F] text-white'
                  : 'border border-white/10 bg-white/8 text-white/95'
              }`}
            >
              <FormattedReply content={msg.content} />

              {msg.forecastAction ? (
                <div className="mt-3 border-t border-white/15 pt-2.5">
                  <button
                    type="button"
                    onClick={onJumpToForecast}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#00A795] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A2E36] transition-colors hover:bg-white"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    View {msg.forecastAction.horizonDays}d {msg.forecastAction.metric} forecast ({msg.forecastAction.department})
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ))}

        {isSending ? (
          <div className="flex items-start">
            <div className="rounded-md border border-white/10 bg-white/8 px-3.5 py-2.5 text-xs text-white/80">
              Querying hospital metrics and computing forecast…
            </div>
          </div>
        ) : null}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-white/10 p-4"
      >
        <div className="flex items-center gap-2 rounded-md border border-white/20 bg-white/5 px-3 py-2 focus-within:border-[#00A795]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about wait times, occupancy, or forecasts..."
            className="w-full bg-transparent text-xs text-white placeholder-white/50 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#00A795] text-[#0A2E36] transition-colors hover:bg-white disabled:opacity-40"
            aria-label="Send query"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
