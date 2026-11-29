/**
 * CodeFlow — AI Learning Assistant Panel Component (M5)
 * 
 * Houses the conversational interface, real-time telemetry context sync,
 * structured explanation messages, 1-click quick actions, and custom prompt inputs.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useAiStore } from '../../store/aiStore.js';
import { ContextIndicator } from './ContextIndicator.js';
import { ExplanationMessage } from './ExplanationMessage.js';
import { QuickActions } from './QuickActions.js';
import {
  Sparkles,
  Zap,
  Trash2,
  X,
  Send,
  Loader2,
  HelpCircle,
  ChevronRight
} from 'lucide-react';

export const AIAssistantPanel: React.FC = () => {
  const isOpen = useAiStore((s) => s.isOpen);
  const togglePanel = useAiStore((s) => s.togglePanel);
  const messages = useAiStore((s) => s.messages);
  const isLoading = useAiStore((s) => s.isLoading);
  const askQuestion = useAiStore((s) => s.askQuestion);
  const askGemini = useAiStore((s) => s.askGemini);
  const cancelRequest = useAiStore((s) => s.cancelRequest);
  const clearConversation = useAiStore((s) => s.clearConversation);

  const [inputVal, setInputVal] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Active request elapsed timer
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

  // Auto-scroll to bottom when messages update or loading state changes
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
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: '#070b13',
        border: '1px solid var(--border-subtle)',
        borderRadius: '8px',
        overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)'
      }}
    >
      {/* 1. Header */}
      <div
        style={{
          height: '38px',
          padding: '0 12px',
          backgroundColor: '#0a0f1d',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '5px',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Zap size={12} color="#ffffff" />
          </div>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#f1f5f9' }}>
            AI Assistant
          </span>
          <span
            style={{
              fontSize: '10px',
              backgroundColor: '#064e3b',
              color: '#6ee7b7',
              padding: '1px 6px',
              borderRadius: '3px',
              fontWeight: 600,
              border: '1px solid #065f46'
            }}
          >
            ⚡ Offline-First
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {/* Clear Button */}
          <button
            onClick={() => clearConversation()}
            title="Clear Conversation History"
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            <Trash2 size={13} />
          </button>

          {/* Close Panel Button */}
          <button
            onClick={() => togglePanel()}
            title="Collapse AI Assistant"
            style={{
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#f1f5f9')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
          >
            <X size={14} />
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
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: 0
        }}
      >
        {messages.map((msg) => (
          <ExplanationMessage key={msg.id} message={msg} />
        ))}

        {/* Loading Spinner / Thinking Bubble with Live Elapsed Timer & Cancel Button */}
        {isLoading && (
          <div
            data-testid="ai-loading-bubble"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 12px',
              backgroundColor: '#0c1322',
              borderRadius: '8px',
              border: '1px solid #1e3a5f',
              color: '#38bdf8',
              fontSize: '11.5px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <Loader2 size={14} className="animate-spin" style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Analyzing execution telemetry with Gemini... ({elapsedSeconds}s)
              </span>
            </div>
            <button
              type="button"
              onClick={() => cancelRequest()}
              data-testid="ai-cancel-button"
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                borderRadius: '4px',
                padding: '2px 8px',
                fontSize: '11px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)';
                e.currentTarget.style.color = '#fca5a5';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                e.currentTarget.style.color = '#f87171';
              }}
            >
              <X size={12} />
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
          padding: '8px 10px',
          borderTop: '1px solid var(--border-subtle)',
          backgroundColor: '#0a0f1d',
          display: 'flex',
          gap: '6px',
          alignItems: 'center',
          flexShrink: 0
        }}
      >
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Ask a question about this step or JavaScript concept..."
          disabled={isLoading}
          style={{
            flex: 1,
            backgroundColor: '#131926',
            border: '1px solid var(--border-subtle)',
            borderRadius: '5px',
            padding: '6px 10px',
            color: '#f1f5f9',
            fontSize: '11.5px',
            outline: 'none',
            fontFamily: 'inherit'
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = '#059669')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
        />
        <button
          type="submit"
          disabled={isLoading || !inputVal.trim()}
          title="Ask Local Tutor (Instant, Offline)"
          data-testid="ai-ask-local-btn"
          style={{
            backgroundColor: inputVal.trim() && !isLoading ? '#059669' : '#1e293b',
            color: inputVal.trim() && !isLoading ? '#ffffff' : '#64748b',
            border: 'none',
            borderRadius: '5px',
            padding: '6px 9px',
            cursor: inputVal.trim() && !isLoading ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '11px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            transition: 'background-color 0.15s ease'
          }}
        >
          <Zap size={12} />
          <span>Ask Local</span>
        </button>
        <button
          type="button"
          onClick={handleAskGemini}
          disabled={isLoading || !inputVal.trim()}
          title="Ask Google Gemini (Cloud, Optional)"
          data-testid="ai-ask-gemini-btn"
          style={{
            backgroundColor: inputVal.trim() && !isLoading ? 'rgba(2, 132, 199, 0.2)' : 'transparent',
            border: '1px solid',
            borderColor: inputVal.trim() && !isLoading ? '#0284c7' : '#1e293b',
            color: inputVal.trim() && !isLoading ? '#38bdf8' : '#475569',
            borderRadius: '5px',
            padding: '6px 9px',
            cursor: inputVal.trim() && !isLoading ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '11px',
            fontWeight: 500,
            whiteSpace: 'nowrap',
            transition: 'all 0.15s ease'
          }}
        >
          <Sparkles size={12} />
          <span>Ask Gemini</span>
        </button>
      </form>
    </div>
  );
};
