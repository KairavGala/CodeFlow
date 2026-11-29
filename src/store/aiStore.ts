/**
 * CodeFlow — AI Assistant Zustand Store (M5)
 * 
 * Manages the AI Learning Assistant state, message history, request lifecycle,
 * retries, and bridges execution telemetry from useWorkspaceStore.
 * Supports offline-first deterministic local explanations and optional Gemini cloud queries.
 */

import { create } from 'zustand';
import {
  AiExplainRequest,
  AiExplainResponse
} from '../../server/schemas/ai.js';
import {
  AdapterInput,
  createExplainRequest,
  QuestionType
} from '../services/aiContextAdapter.js';
import {
  AiClientError,
  explainExecution
} from '../services/aiClient.js';
import { generateLocalExplanation } from '../services/localExplanationService.js';
import { useWorkspaceStore } from './workspaceStore.js';

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: number;
  questionType?: QuestionType;
  userPrompt?: string;
  explanation?: AiExplainResponse;
  source?: 'local' | 'gemini';
  error?: {
    code: string;
    message: string;
    isRetryable: boolean;
  };
  stepContext?: {
    step: number;
    line?: number | null;
    description?: string;
  };
}

export interface AskQuestionOptions {
  source?: 'local' | 'gemini';
}

export interface AiStoreState {
  // Panel Visibility
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  togglePanel: () => void;

  // Conversation History
  messages: AiChatMessage[];
  isLoading: boolean;
  error: {
    code: string;
    message: string;
    isRetryable: boolean;
  } | null;

  // Last Request Tracking for Retry
  lastRequest: {
    questionType: QuestionType;
    userPrompt?: string;
    adapterInput: AdapterInput;
    source: 'local' | 'gemini';
  } | null;

  // Actions
  askQuestion: (
    questionType: QuestionType,
    userPrompt?: string,
    customInput?: Partial<AdapterInput>,
    options?: AskQuestionOptions
  ) => Promise<void>;
  askGemini: (
    userPrompt: string,
    customInput?: Partial<AdapterInput>
  ) => Promise<void>;
  retryLastQuestion: () => Promise<void>;
  cancelRequest: () => void;
  clearConversation: () => void;
}

const WELCOME_MESSAGE: AiChatMessage = {
  id: 'msg-welcome',
  sender: 'assistant',
  timestamp: Date.now(),
  source: 'local',
  explanation: {
    directExplanation: 'Hello! I am your CodeFlow AI Learning Assistant. All quick actions below provide instant, deterministic explanations grounded directly in your recorded runtime telemetry without requiring API keys or network access.',
    reasoningSteps: [
      'Write or load a JavaScript program in the editor and click Execute.',
      'Use the Playback Controls to step forward, backward, or jump to any step.',
      'Click any Quick Action below for instant local execution analysis (Explain Step, Variable Change, Branch Decision, Call Stack, or Summary).',
      'For open-ended questions, you can ask the local tutor or optionally query Google Gemini.'
    ],
    connectionToExecution: 'Local explanations are computed deterministically from active AST snapshots and events.',
    jsConcept: 'Interactive Deterministic Program Comprehension',
    takeaway: 'Observing concrete execution telemetry builds stronger mental models than theoretical speculation.'
  }
};

let activeAbortController: AbortController | null = null;

export const useAiStore = create<AiStoreState>((set, get) => ({
  isOpen: false,
  setIsOpen: (open) => set({ isOpen: open }),
  togglePanel: () => set((state) => ({ isOpen: !state.isOpen })),

  messages: [WELCOME_MESSAGE],
  isLoading: false,
  error: null,
  lastRequest: null,

  askQuestion: async (questionType, userPrompt, customInput, options) => {
    const requestedSource: 'local' | 'gemini' = options?.source ?? 'local';

    // 0. Abort any previous in-flight request before launching a new one
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }

    // 1. Gather Telemetry Context from Workspace Store
    const ws = useWorkspaceStore.getState();
    const adapterInput: AdapterInput = {
      sourceCode: customInput?.sourceCode ?? ws.sourceCode,
      session: customInput?.session !== undefined ? customInput.session : ws.session,
      currentStep: customInput?.currentStep ?? ws.currentStep,
      totalSteps: customInput?.totalSteps ?? ws.totalSteps,
      currentSnapshot: customInput?.currentSnapshot !== undefined ? customInput.currentSnapshot : ws.currentSnapshot,
      currentEvent: customInput?.currentEvent !== undefined ? customInput.currentEvent : ws.currentEvent,
      activeLine: customInput?.activeLine !== undefined ? customInput.activeLine : ws.activeLine,
      activeColumn: customInput?.activeColumn !== undefined ? customInput.activeColumn : ws.activeColumn,
      error: customInput?.error !== undefined ? customInput.error : ws.error
    };

    const currentStepNum = adapterInput.currentStep ?? 0;
    const currentLineNum = adapterInput.activeLine ?? null;
    const currentEventDesc = adapterInput.currentEvent?.description;

    // 2. Add User Message
    const userMessageId = `msg-user-${Date.now()}`;
    const userMessage: AiChatMessage = {
      id: userMessageId,
      sender: 'user',
      timestamp: Date.now(),
      questionType,
      userPrompt,
      source: requestedSource,
      stepContext: {
        step: currentStepNum,
        line: currentLineNum,
        description: currentEventDesc
      }
    };

    // If local explanation requested (default):
    if (requestedSource === 'local') {
      const explanation = generateLocalExplanation(questionType, userPrompt, adapterInput);

      const assistantMessage: AiChatMessage = {
        id: `msg-ai-${Date.now()}`,
        sender: 'assistant',
        timestamp: Date.now(),
        questionType,
        source: 'local',
        explanation,
        stepContext: {
          step: currentStepNum,
          line: currentLineNum,
          description: currentEventDesc
        }
      };

      set((state) => ({
        messages: [...state.messages, userMessage, assistantMessage],
        isLoading: false,
        error: null,
        lastRequest: {
          questionType,
          userPrompt,
          adapterInput,
          source: 'local'
        }
      }));
      return;
    }

    // 3. Otherwise: Cloud Gemini Request
    const abortController = new AbortController();
    activeAbortController = abortController;

    set((state) => ({
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
      lastRequest: {
        questionType,
        userPrompt,
        adapterInput,
        source: 'gemini'
      }
    }));

    // Prepare AI Request Payload
    const requestPayload = createExplainRequest(questionType, userPrompt, adapterInput);

    try {
      // 4. Dispatch Request with abort signal
      const response = await explainExecution(requestPayload, {
        signal: abortController.signal
      });

      // 5. Add Assistant Explanation Message
      const assistantMessage: AiChatMessage = {
        id: `msg-ai-${Date.now()}`,
        sender: 'assistant',
        timestamp: Date.now(),
        questionType,
        source: 'gemini',
        explanation: response.data,
        stepContext: {
          step: currentStepNum,
          line: currentLineNum,
          description: currentEventDesc
        }
      };

      set((state) => ({
        messages: [...state.messages, assistantMessage],
        isLoading: false,
        error: null
      }));
    } catch (err: any) {
      const errorInfo = {
        code: err instanceof AiClientError ? err.code : 'UNKNOWN_ERROR',
        message: err.message || 'An error occurred while generating explanation.',
        isRetryable: err instanceof AiClientError ? err.isRetryable : true
      };

      // Add Assistant Error Message
      const errorMessage: AiChatMessage = {
        id: `msg-ai-err-${Date.now()}`,
        sender: 'assistant',
        timestamp: Date.now(),
        questionType,
        source: 'gemini',
        error: errorInfo,
        stepContext: {
          step: currentStepNum,
          line: currentLineNum,
          description: currentEventDesc
        }
      };

      set((state) => ({
        messages: [...state.messages, errorMessage],
        isLoading: false,
        error: errorInfo
      }));
    } finally {
      if (activeAbortController === abortController) {
        activeAbortController = null;
      }
    }
  },

  askGemini: async (userPrompt, customInput) => {
    return get().askQuestion('custom', userPrompt, customInput, { source: 'gemini' });
  },

  retryLastQuestion: async () => {
    const { lastRequest, isLoading } = get();
    if (!lastRequest || isLoading) return;

    const { questionType, userPrompt, adapterInput, source } = lastRequest;
    await get().askQuestion(questionType, userPrompt, adapterInput, { source });
  },

  cancelRequest: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    set({ isLoading: false });
  },

  clearConversation: () => {
    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    set({
      messages: [WELCOME_MESSAGE],
      error: null,
      lastRequest: null,
      isLoading: false
    });
  }
}));
