/**
 * CodeFlow — AI Learning Assistant Panel Component
 *
 * Houses the conversational interface, real-time telemetry context sync,
 * structured explanation messages, 1-click quick actions, and custom prompt inputs.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAiStore } from '../../store/aiStore.js';
import { useOnboardingStore } from '../../store/onboardingStore.js';
import { checkAiHealth } from '../../services/aiClient.js';
import { ContextIndicator } from './ContextIndicator.js';
import { ExplanationMessage } from './ExplanationMessage.js';
import { QuickActions } from './QuickActions.js';
import {
  Sparkles,
  Zap,
  Trash2,
  X,
  Loader2,
  MessageSquareCode
} from 'lucide-react';

export type CloudHealthStatus = 'unknown' | 'ready' | 'unconfigured' | 'unreachable';

export interface AIAssistantPanelProps {
  isOpenOverride?: boolean;
  cloudStatusOverride?: CloudHealthStatus;
  cloudModelOverride?: string | null;
}

export const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({
  isOpenOverride,
  cloudStatusOverride,
  cloudModelOverride
}) => {
  const storeIsOpen = useAiStore((s) => s.isOpen);
  const isOpen = isOpenOverride !== undefined ? isOpenOverride : storeIsOpen;
  const togglePanel = useAiStore((s) => s.togglePanel);
  const messages = useAiStore((s) => s.messages);
  const isLoading = useAiStore((s) => s.isLoading);
  const askQuestion = useAiStore((s) => s.askQuestion);
  const askGemini = useAiStore((s) => s.askGemini);
  const cancelRequest = useAiStore((s) => s.cancelRequest);
  const clearConversation = useAiStore((s) => s.clearConversation);

  const [inputVal, setInputVal] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [storeCloudStatus, setStoreCloudStatus] = useState<CloudHealthStatus>('unknown');
  const [storeCloudModel, setStoreCloudModel] = useState<string | null>(null);
  const isOnboardingOpen = useOnboardingStore((s) => s.isOnboardingOpen);
  const isShortcutsOpen = useOnboardingStore((s) => s.isShortcutsOpen);
  const scrollRef = useRef<HTMLDivElement>(null);

  const cloudStatus = cloudStatusOverride ?? storeCloudStatus;
  const cloudModel = cloudModelOverride !== undefined ? cloudModelOverride : storeCloudModel;

  // Check Gemini API health once when opened without triggering any LLM generation (F25).
  // Uses shared checkAiHealth() so HTTP 503 `{ configured: false }` is classified as unconfigured.
  useEffect(() => {
    if (!isOpen || cloudStatusOverride !== undefined || typeof window === 'undefined' || typeof fetch !== 'function') {
      return;
    }
    let cancelled = false;
    checkAiHealth()
      .then((data) => {
        if (cancelled) return;
        setStoreCloudModel(typeof data.model === 'string' ? data.model : null);
        setStoreCloudStatus(data.configured ? 'ready' : 'unconfigured');
      })
      .catch(() => {
        if (!cancelled) setStoreCloudStatus('unreachable');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, cloudStatusOverride]);

  // Escape closes the AI Tutor drawer and restores focus to its toggle button (F9)
  useEffect(() => {
    if (!isOpen || isOnboardingOpen || isShortcutsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        togglePanel();
        window.requestAnimationFrame(() => {
          const trigger = document.querySelector<HTMLElement>('[aria-controls="ai-tutor-drawer"]');
          trigger?.focus();
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isOnboardingOpen, isShortcutsOpen, togglePanel]);

  useEffect(() => {
    if (!isLoading) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputVal.trim();
    if (!trimmed || isLoading) return;

    askQuestion('custom', trimmed, undefined, { source: 'local' });
    setInputVal('');
  };

  const handleAskGemini = () => {
    const trimmed = inputVal.trim();
    if (!trimmed || isLoading) return;

    askGemini(trimmed);
    setInputVal('');
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="panel-container"
      style={{
        height: '100%',
        boxShadow: 'var(--shadow-md)'
      }}
    >
      {/* 1. Header */}
      <div
        style={{
          height: '40px',
          minHeight: '40px',
          padding: '0 12px',
          backgroundColor: 'var(--bg-panel-header)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-active)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <MessageSquareCode size={14} strokeWidth={1.5} color="var(--accent-emerald)" />
          </div>
          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
            AI Tutor
          </span>
          <span className="badge badge-emerald" style={{ gap: '4px' }}>
            <Zap size={10} strokeWidth={1.75} />
            <span>Offline-first</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <button
            type="button"
            onClick={() => clearConversation()}
            title="Clear conversation"
            aria-label="Clear conversation"
            className="cf-btn"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-rose)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <Trash2 size={14} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => togglePanel()}
            title="Close AI Tutor"
            aria-label="Close AI Tutor"
            className="cf-btn"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* 2. Context Telemetry Strip */}
      <ContextIndicator />

      {/* 3. Messages Stream */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          minHeight: 0,
          backgroundColor: 'var(--bg-canvas)'
        }}
      >
        {messages.map((msg) => (
          <ExplanationMessage key={msg.id} message={msg} />
        ))}

        {isLoading && (
          <div
            data-testid="ai-loading-bubble"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '10px 12px',
              backgroundColor: 'var(--bg-panel)',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              color: 'var(--accent-cyan)',
              fontSize: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <Loader2 size={14} strokeWidth={1.75} className="animate-spin" style={{ flexShrink: 0 }} />
              <span className="tabular-nums" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Querying Gemini ({elapsedSeconds}s)
              </span>
            </div>
            <button
              type="button"
              onClick={() => cancelRequest()}
              data-testid="ai-cancel-button"
              className="cf-btn"
              style={{
                backgroundColor: 'rgba(229, 72, 77, 0.14)',
                border: '1px solid rgba(229, 72, 77, 0.35)',
                color: '#f8898c',
                borderRadius: '6px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0
              }}
            >
              <X size={12} strokeWidth={1.5} />
              <span>Cancel</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. Quick Actions Bar */}
      <QuickActions />

      {/* 5. Custom Inquiry Input Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-panel-header)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          flexShrink: 0
        }}
      >
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Ask about this step"
          aria-label="Ask a question about execution"
          disabled={isLoading}
          style={{
            width: '100%',
            height: '32px',
            backgroundColor: 'var(--bg-canvas)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '0 10px',
            color: 'var(--text-primary)',
            fontSize: '12px',
            outline: 'none',
            fontFamily: 'inherit'
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--accent-cyan)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <span
            title={
              cloudStatus === 'ready'
                ? `Cloud query ready via ${cloudModel || 'Gemini'}; Local quick explanations work offline.`
                : cloudStatus === 'unconfigured'
                ? 'GEMINI_API_KEY is not configured on the server. Local explanations continue offline.'
                : cloudStatus === 'unreachable'
                ? 'Health check unreachable; local tutor remains active.'
                : 'Offline-first local execution tutor'
            }
            style={{
              fontSize: '11px',
              color:
                cloudStatus === 'ready'
                  ? 'var(--text-secondary)'
                  : cloudStatus === 'unconfigured'
                  ? '#f3c669'
                  : 'var(--text-muted)'
            }}
          >
            {cloudStatus === 'ready'
              ? `Local ready · ${cloudModel || 'Gemini'} ready`
              : cloudStatus === 'unconfigured'
              ? 'Local ready · Cloud key missing'
              : cloudStatus === 'unreachable'
              ? 'Local ready · Cloud offline'
              : 'Offline-first local tutor'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
          <button
            type="submit"
            disabled={isLoading || !inputVal.trim()}
            title="Ask local tutor (instant, offline)"
            data-testid="ai-ask-local-btn"
            className="cf-btn"
            style={{
              height: '28px',
              backgroundColor: inputVal.trim() && !isLoading ? 'var(--text-primary)' : 'var(--bg-surface-active)',
              color: inputVal.trim() && !isLoading ? 'var(--bg-canvas)' : 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '6px',
              padding: '0 10px',
              cursor: inputVal.trim() && !isLoading ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11.5px',
              fontWeight: 500,
              whiteSpace: 'nowrap'
            }}
          >
            <Zap size={12} strokeWidth={1.75} />
            <span>Ask Local</span>
          </button>

          <button
            type="button"
            onClick={handleAskGemini}
            disabled={isLoading || !inputVal.trim()}
            title="Ask Google Gemini (optional cloud query)"
            data-testid="ai-ask-gemini-btn"
            className="cf-btn"
            style={{
              height: '28px',
              backgroundColor: 'transparent',
              border: `1px solid ${inputVal.trim() && !isLoading ? 'var(--border-muted)' : 'var(--border-subtle)'}`,
              color: inputVal.trim() && !isLoading ? 'var(--accent-cyan)' : 'var(--text-muted)',
              borderRadius: '6px',
              padding: '0 10px',
              cursor: inputVal.trim() && !isLoading ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '11.5px',
              fontWeight: 500,
              whiteSpace: 'nowrap'
            }}
          >
            <Sparkles size={12} strokeWidth={1.5} />
            <span>Ask Gemini</span>
          </button>
          </div>
        </div>
      </form>
    </div>
  );
};
