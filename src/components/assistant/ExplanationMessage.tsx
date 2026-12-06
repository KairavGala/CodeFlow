/**
 * CodeFlow — AI Explanation Message Component
 *
 * Formats user inquiries and structured pedagogical explanations
 * with clear separation between local offline analysis and optional Gemini answers.
 */

import React from 'react';
import { AiChatMessage, useAiStore } from '../../store/aiStore.js';
import { formatTelemetryText } from '../../utils/formatTelemetry.js';
import {
  Sparkles,
  Zap,
  User,
  AlertTriangle,
  RotateCw,
  Lightbulb,
  Cpu,
  Layers,
  Info
} from 'lucide-react';

interface ExplanationMessageProps {
  message: AiChatMessage;
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  step: 'Explain step',
  branch: 'Branch decision',
  variable: 'Variable change',
  function: 'Function stack',
  error: 'Runtime error',
  summary: 'Program summary',
  custom: 'Question'
};

export const ExplanationMessage: React.FC<ExplanationMessageProps> = ({ message }) => {
  const retryLastQuestion = useAiStore((s) => s.retryLastQuestion);
  const isLoading = useAiStore((s) => s.isLoading);

  const isUser = message.sender === 'user';
  const isGemini = message.source === 'gemini';
  const explanation = message.explanation;
  const error = message.error;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px',
        backgroundColor: isUser ? 'var(--bg-panel-header)' : 'var(--bg-panel)',
        borderRadius: '10px',
        border: '1px solid var(--border-subtle)',
        fontSize: '12.5px',
        lineHeight: 1.5,
        color: 'var(--text-primary)'
      }}
    >
      {/* Header Row 1: Sender + Source Badge + Timestamp */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '11.5px',
          color: 'var(--text-muted)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-active)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            {isUser ? (
              <User size={12} strokeWidth={1.5} color="var(--text-secondary)" />
            ) : isGemini ? (
              <Sparkles size={12} strokeWidth={1.5} color="var(--accent-cyan)" />
            ) : (
              <Zap size={12} strokeWidth={1.5} color="var(--accent-emerald)" />
            )}
          </div>

          <span style={{ fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
            {isUser ? 'You' : isGemini ? 'Gemini' : 'Local Tutor'}
          </span>

          {!isUser && (
            <span
              data-testid={`tutor-badge-${message.source ?? 'local'}`}
              className={`badge ${isGemini ? 'badge-cyan' : 'badge-emerald'}`}
              style={{ fontSize: '10.5px', whiteSpace: 'nowrap' }}
            >
              {isGemini ? 'Gemini Cloud' : 'Offline'}
            </span>
          )}
        </div>

        <span className="tabular-nums" style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {/* Header Row 2: Question Type & Step Coordinate Metadata */}
      {(message.questionType || message.stepContext) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '11px',
            color: 'var(--text-muted)',
            flexWrap: 'wrap'
          }}
        >
          {message.questionType && (
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
              {QUESTION_TYPE_LABELS[message.questionType] || message.questionType}
            </span>
          )}
          {message.questionType && message.stepContext && <span aria-hidden="true">·</span>}
          {message.stepContext && (
            <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
              {message.stepContext.line ? `L${message.stepContext.line} · ` : ''}
              Step {message.stepContext.step + 1}
            </span>
          )}
        </div>
      )}

      {/* User Content */}
      {isUser && (
        <div style={{ color: 'var(--text-primary)', fontWeight: 400 }}>
          {message.userPrompt || QUESTION_TYPE_LABELS[message.questionType || 'custom']}
        </div>
      )}

      {/* Assistant Error State */}
      {!isUser && error && (
        <div
          data-testid="ai-error-message"
          style={{
            backgroundColor: error.code === 'REQUEST_CANCELLED' ? 'var(--bg-canvas)' : '#221416',
            border: `1px solid ${error.code === 'REQUEST_CANCELLED' ? 'var(--border-subtle)' : 'rgba(229, 72, 77, 0.4)'}`,
            borderRadius: '8px',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: error.code === 'REQUEST_CANCELLED' ? 'var(--text-secondary)' : '#f8898c' }}>
            <AlertTriangle size={14} strokeWidth={1.5} />
            <span style={{ fontWeight: 500 }}>
              {error.code === 'AI_TIMEOUT' || error.code === 'AI_UPSTREAM_UNAVAILABLE'
                ? 'Cloud Tutor Temporarily Unavailable'
                : error.code}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              ({error.code})
            </span>
          </div>

          <div style={{ color: error.code === 'REQUEST_CANCELLED' ? 'var(--text-secondary)' : '#fca5a5', fontSize: '12px', lineHeight: 1.5 }}>
            {error.message}
          </div>

          {(error.code === 'AI_TIMEOUT' || error.code === 'AI_UPSTREAM_UNAVAILABLE') && (
            <div
              style={{
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '8px 10px',
                color: 'var(--text-secondary)',
                fontSize: '11.5px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                lineHeight: 1.45
              }}
            >
              <Info size={13} strokeWidth={1.5} color="var(--accent-cyan)" style={{ marginTop: '2px', flexShrink: 0 }} />
              <span>
                <strong style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Offline mode active:</strong>{' '}
                Local Tutor explanations, stepping, and visual inspection continue offline.
              </span>
            </div>
          )}

          {error.isRetryable && (
            <div>
              <button
                type="button"
                onClick={() => retryLastQuestion()}
                disabled={isLoading}
                className="cf-btn"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-surface-active)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-muted)',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  fontSize: '11.5px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  fontWeight: 500
                }}
              >
                <RotateCw size={12} strokeWidth={1.5} className={isLoading ? 'animate-spin' : ''} />
                <span>Retry request</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Assistant Explanation Output */}
      {!isUser && explanation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ color: 'var(--text-primary)', fontSize: '12.5px', lineHeight: 1.6 }}>
            {formatTelemetryText(explanation.directExplanation)}
          </div>

          {explanation.reasoningSteps && explanation.reasoningSteps.length > 0 && (
            <details
              className="cf-details"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '8px 10px'
              }}
            >
              <summary
                className="cf-details-summary"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 500,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  listStyle: 'none'
                }}
              >
                <Layers size={12} strokeWidth={1.5} />
                <span>Execution steps ({explanation.reasoningSteps.length})</span>
              </summary>
              <ol
                style={{
                  margin: '8px 0 0 0',
                  paddingLeft: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  color: 'var(--text-secondary)',
                  fontSize: '12px'
                }}
              >
                {explanation.reasoningSteps.map((step, idx) => (
                  <li key={idx} style={{ paddingLeft: '2px' }}>
                    {formatTelemetryText(step)}
                  </li>
                ))}
              </ol>
            </details>
          )}

          {explanation.connectionToExecution && (
            <details
              className="cf-details"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '8px 10px',
                fontSize: '11.5px'
              }}
            >
              <summary
                className="cf-details-summary"
                style={{
                  fontSize: '11.5px',
                  fontWeight: 500,
                  color: '#7dd3fc',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  listStyle: 'none'
                }}
              >
                <Cpu size={12} strokeWidth={1.5} />
                <span>Telemetry link</span>
              </summary>
              <div style={{ marginTop: '6px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                {formatTelemetryText(explanation.connectionToExecution)}
              </div>
            </details>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '2px' }}>
            {explanation.jsConcept && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Concept</span>
                <span className="badge badge-purple">{explanation.jsConcept}</span>
              </div>
            )}

            {explanation.takeaway && (
              <div
                style={{
                  backgroundColor: 'rgba(76, 195, 138, 0.08)',
                  border: '1px solid rgba(76, 195, 138, 0.25)',
                  borderRadius: '8px',
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)'
                }}
              >
                <Lightbulb size={14} strokeWidth={1.5} color="var(--accent-emerald)" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <strong style={{ color: '#6ee7b7', fontWeight: 500 }}>Takeaway: </strong>
                  <span>{explanation.takeaway}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
