/**
 * CodeFlow — AI Explanation Message Component
 * 
 * Formats user inquiries and structured educational explanations returned
 * by Google Gemini with clear separation between direct answers, runtime telemetry
 * connections, JavaScript concepts, and key takeaways.
 */

import React from 'react';
import { AiChatMessage, useAiStore } from '../../store/aiStore.js';
import {
  Sparkles,
  User,
  AlertTriangle,
  RotateCw,
  Lightbulb,
  CheckCircle2,
  Cpu,
  Layers
} from 'lucide-react';

interface ExplanationMessageProps {
  message: AiChatMessage;
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  step: 'Explain Step',
  branch: 'Branch Decision',
  variable: 'Variable Mutation',
  function: 'Function Execution',
  error: 'Runtime Error',
  summary: 'Program Summary',
  custom: 'Question'
};

export const ExplanationMessage: React.FC<ExplanationMessageProps> = ({ message }) => {
  const retryLastQuestion = useAiStore((s) => s.retryLastQuestion);
  const isLoading = useAiStore((s) => s.isLoading);

  const isUser = message.sender === 'user';
  const explanation = message.explanation;
  const error = message.error;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        padding: '10px 12px',
        backgroundColor: isUser ? '#101726' : '#0b101d',
        borderRadius: '8px',
        border: isUser ? '1px solid #1e293b' : '1px solid #1a2234',
        fontSize: '12px',
        lineHeight: 1.5,
        color: '#e2e8f0'
      }}
    >
      {/* Header: Sender + Type Badge + Timestamp */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '11px',
          color: '#64748b'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {isUser ? (
            <>
              <div
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  backgroundColor: '#1e293b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <User size={11} color="#94a3b8" />
              </div>
              <span style={{ fontWeight: 600, color: '#94a3b8' }}>You</span>
            </>
          ) : (
            <>
              <div
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Sparkles size={11} color="#ffffff" />
              </div>
              <span style={{ fontWeight: 600, color: '#38bdf8' }}>CodeFlow Assistant</span>
            </>
          )}

          {message.questionType && (
            <span
              style={{
                fontSize: '10px',
                padding: '1px 6px',
                borderRadius: '4px',
                backgroundColor: '#131f37',
                color: '#38bdf8',
                fontWeight: 500
              }}
            >
              {QUESTION_TYPE_LABELS[message.questionType] || message.questionType}
            </span>
          )}

          {message.stepContext && (
            <span
              style={{
                fontSize: '10px',
                color: '#64748b',
                fontFamily: 'monospace'
              }}
            >
              Step {message.stepContext.step + 1}
              {message.stepContext.line ? ` (L${message.stepContext.line})` : ''}
            </span>
          )}
        </div>

        <span style={{ fontSize: '10px', color: '#475569' }}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {/* User Content */}
      {isUser && (
        <div style={{ color: '#cbd5e1', paddingTop: '2px', fontWeight: 500 }}>
          {message.userPrompt || QUESTION_TYPE_LABELS[message.questionType || 'custom']}
        </div>
      )}

      {/* Assistant Error State */}
      {!isUser && error && (
        <div
          data-testid="ai-error-message"
          style={{
            backgroundColor: error.code === 'REQUEST_CANCELLED' ? '#141824' : '#1c131a',
            border: `1px solid ${error.code === 'REQUEST_CANCELLED' ? '#334155' : '#7f1d1d'}`,
            borderRadius: '6px',
            padding: '8px 10px',
            marginTop: '4px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: error.code === 'REQUEST_CANCELLED' ? '#94a3b8' : '#f87171' }}>
            <AlertTriangle size={14} />
            <span style={{ fontWeight: 600 }}>{error.code}</span>
          </div>
          <div style={{ color: error.code === 'REQUEST_CANCELLED' ? '#cbd5e1' : '#fca5a5', fontSize: '11px' }}>{error.message}</div>
          {error.isRetryable && (
            <div style={{ paddingTop: '2px' }}>
              <button
                onClick={() => retryLastQuestion()}
                disabled={isLoading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: error.code === 'REQUEST_CANCELLED' ? '#1e293b' : '#7f1d1d',
                  color: '#ffffff',
                  border: error.code === 'REQUEST_CANCELLED' ? '1px solid #475569' : 'none',
                  borderRadius: '4px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  fontWeight: 600
                }}
              >
                <RotateCw size={11} className={isLoading ? 'animate-spin' : ''} />
                <span>Retry Request</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Assistant Explanation Output */}
      {!isUser && explanation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
          {/* 1. Direct Explanation */}
          <div
            style={{
              color: '#f1f5f9',
              fontSize: '12.5px',
              lineHeight: 1.6,
              fontWeight: 400
            }}
          >
            {explanation.directExplanation}
          </div>

          {/* 2. Reasoning Steps */}
          {explanation.reasoningSteps && explanation.reasoningSteps.length > 0 && (
            <div
              style={{
                backgroundColor: '#111726',
                border: '1px solid #1e293b',
                borderRadius: '6px',
                padding: '8px 12px'
              }}
            >
              <div
                style={{
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  color: '#94a3b8',
                  letterSpacing: '0.05em',
                  marginBottom: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Layers size={11} />
                <span>Execution Progression</span>
              </div>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  color: '#cbd5e1',
                  fontSize: '11.5px'
                }}
              >
                {explanation.reasoningSteps.map((step, idx) => (
                  <li key={idx} style={{ paddingLeft: '2px' }}>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* 3. Connection to Execution Telemetry */}
          {explanation.connectionToExecution && (
            <div
              style={{
                backgroundColor: '#0c1524',
                border: '1px solid #0369a1',
                borderRadius: '6px',
                padding: '8px 12px',
                fontSize: '11.5px'
              }}
            >
              <div
                style={{
                  fontSize: '10px',
                  textTransform: 'uppercase',
                  fontWeight: 700,
                  color: '#38bdf8',
                  letterSpacing: '0.05em',
                  marginBottom: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Cpu size={11} />
                <span>Runtime Telemetry Link</span>
              </div>
              <div style={{ color: '#bae6fd' }}>{explanation.connectionToExecution}</div>
            </div>
          )}

          {/* 4. Footer: JavaScript Concept Tag + Pedagogical Takeaway */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              paddingTop: '2px'
            }}
          >
            {/* Concept Tag */}
            {explanation.jsConcept && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '10.5px', color: '#94a3b8', fontWeight: 500 }}>
                  Core Concept:
                </span>
                <span
                  style={{
                    backgroundColor: '#1f1e38',
                    color: '#c084fc',
                    border: '1px solid #581c87',
                    borderRadius: '4px',
                    padding: '1px 8px',
                    fontSize: '11px',
                    fontWeight: 600
                  }}
                >
                  {explanation.jsConcept}
                </span>
              </div>
            )}

            {/* Takeaway Box */}
            {explanation.takeaway && (
              <div
                style={{
                  backgroundColor: '#121b18',
                  border: '1px solid #065f46',
                  borderRadius: '6px',
                  padding: '7px 10px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '6px',
                  fontSize: '11.5px',
                  color: '#a7f3d0'
                }}
              >
                <Lightbulb size={13} color="#34d399" style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <strong style={{ color: '#6ee7b7' }}>Takeaway: </strong>
                  {explanation.takeaway}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
