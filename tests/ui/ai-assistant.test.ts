import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useAiStore } from '../../src/store/aiStore.js';
import * as aiClient from '../../src/services/aiClient.js';
import { AiClientError } from '../../src/services/aiClient.js';

describe('AI Assistant Store & Client Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAiStore.getState().clearConversation();
  });

  it('initializes with welcome message and closed state (secondary by default)', () => {
    const state = useAiStore.getState();
    expect(state.isOpen).toBe(false);
    expect(state.messages.length).toBe(1);
    expect(state.messages[0].sender).toBe('assistant');
    expect(state.messages[0].explanation?.directExplanation).toContain('Hello! I am your CodeFlow AI');
  });

  it('toggles panel open/close state', () => {
    const store = useAiStore.getState();
    expect(useAiStore.getState().isOpen).toBe(false);

    store.togglePanel();
    expect(useAiStore.getState().isOpen).toBe(true);

    store.togglePanel();
    expect(useAiStore.getState().isOpen).toBe(false);
  });

  it('successfully asks a question and records user and assistant messages', async () => {
    const mockExplanation = {
      directExplanation: 'The variable count is incremented by 1.',
      reasoningSteps: ['Read count (5)', 'Added 1 (6)', 'Reassigned to count'],
      connectionToExecution: 'Line 3: count = 6',
      jsConcept: 'Arithmetic Evaluation',
      takeaway: 'Increment operators modify in-place.'
    };

    vi.spyOn(aiClient, 'explainExecution').mockResolvedValueOnce({
      success: true,
      data: mockExplanation,
      metadata: { attempts: 1, durationMs: 200, model: 'gemini-3.8-flash' }
    });

    const store = useAiStore.getState();
    await store.askQuestion('variable', 'Why did count change?', {
      sourceCode: 'let count = 5;\ncount++;',
      currentStep: 1,
      totalSteps: 2
    }, { source: 'gemini' });

    const messages = useAiStore.getState().messages;
    expect(messages.length).toBe(3); // Welcome + User + Assistant

    const userMsg = messages[1];
    expect(userMsg.sender).toBe('user');
    expect(userMsg.userPrompt).toBe('Why did count change?');
    expect(userMsg.questionType).toBe('variable');

    const aiMsg = messages[2];
    expect(aiMsg.sender).toBe('assistant');
    expect(aiMsg.explanation?.directExplanation).toBe('The variable count is incremented by 1.');
    expect(aiMsg.explanation?.jsConcept).toBe('Arithmetic Evaluation');

    expect(useAiStore.getState().isLoading).toBe(false);
    expect(useAiStore.getState().error).toBeNull();
  });

  it('handles service errors gracefully and supports retrying last question', async () => {
    vi.spyOn(aiClient, 'explainExecution')
      .mockRejectedValueOnce(
        new AiClientError('Gemini 503 Unavailable', {
          code: 'AI_UPSTREAM_UNAVAILABLE',
          isRetryable: true,
          statusCode: 503
        })
      )
      .mockResolvedValueOnce({
        success: true,
        data: {
          directExplanation: 'Success after retry.',
          reasoningSteps: [],
          connectionToExecution: '',
          jsConcept: 'Retry Mechanism',
          takeaway: 'Transient errors resolve upon retry.'
        }
      });

    const store = useAiStore.getState();

    // 1. Initial attempt fails
    await store.askQuestion('step', 'Explain this', {
      sourceCode: 'let a = 1;',
      currentStep: 0,
      totalSteps: 1
    }, { source: 'gemini' });

    const errState = useAiStore.getState();
    expect(errState.error?.code).toBe('AI_UPSTREAM_UNAVAILABLE');
    expect(errState.error?.isRetryable).toBe(true);

    // 2. Retry succeeds
    await store.retryLastQuestion();

    const finalState = useAiStore.getState();
    expect(finalState.error).toBeNull();
    const lastMsg = finalState.messages[finalState.messages.length - 1];
    expect(lastMsg.explanation?.directExplanation).toBe('Success after retry.');
  });

  it('clears conversation back to welcome message', () => {
    const store = useAiStore.getState();
    store.clearConversation();

    const state = useAiStore.getState();
    expect(state.messages.length).toBe(1);
    expect(state.messages[0].id).toBe('msg-welcome');
    expect(state.error).toBeNull();
  });

  it('cancels an in-flight question via cancelRequest() and records REQUEST_CANCELLED', async () => {
    let capturedSignal: AbortSignal | undefined;

    vi.spyOn(aiClient, 'explainExecution').mockImplementation(async (_payload, options) => {
      capturedSignal = options?.signal;
      return new Promise((_resolve, reject) => {
        if (options?.signal) {
          options.signal.addEventListener('abort', () => {
            reject(
              new AiClientError('Explanation request was cancelled by user.', {
                code: 'REQUEST_CANCELLED',
                isRetryable: true
              })
            );
          });
        }
      });
    });

    const store = useAiStore.getState();
    const askPromise = store.askGemini('Tell me about closures');

    // Request is in-flight
    expect(useAiStore.getState().isLoading).toBe(true);
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    // User cancels the request
    store.cancelRequest();

    await askPromise;

    const state = useAiStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error?.code).toBe('REQUEST_CANCELLED');
    expect(state.error?.isRetryable).toBe(true);
    expect(capturedSignal?.aborted).toBe(true);

    const lastMsg = state.messages[state.messages.length - 1];
    expect(lastMsg.sender).toBe('assistant');
    expect(lastMsg.error?.code).toBe('REQUEST_CANCELLED');
  });

  it('automatically aborts a previous in-flight question when a new question is asked', async () => {
    const signals: AbortSignal[] = [];

    vi.spyOn(aiClient, 'explainExecution').mockImplementation(async (_payload, options) => {
      if (options?.signal) {
        signals.push(options.signal);
      }
      return new Promise((resolve, reject) => {
        if (options?.signal) {
          options.signal.addEventListener('abort', () => {
            reject(
              new AiClientError('Explanation request was cancelled by user.', {
                code: 'REQUEST_CANCELLED',
                isRetryable: true
              })
            );
          });
        }
        // second call resolves immediately
        if (signals.length === 2) {
          resolve({
            success: true,
            data: {
              directExplanation: 'Second question answered.',
              reasoningSteps: [],
              connectionToExecution: '',
              jsConcept: 'Async Flow',
              takeaway: 'New queries supersede old queries.'
            }
          });
        }
      });
    });

    const store = useAiStore.getState();
    const firstPromise = store.askGemini('First question');
    expect(signals.length).toBe(1);
    expect(signals[0].aborted).toBe(false);

    // Launch second question while first is pending
    const secondPromise = store.askGemini('Second question');
    expect(signals.length).toBe(2);
    expect(signals[0].aborted).toBe(true);

    await Promise.all([firstPromise, secondPromise]);

    const state = useAiStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('routes quick actions to deterministic local explanations without calling Gemini', async () => {
    const explainSpy = vi.spyOn(aiClient, 'explainExecution');

    const store = useAiStore.getState();
    await store.askQuestion('step', undefined, {
      sourceCode: 'let x = 10;',
      currentStep: 0,
      totalSteps: 1,
      currentEvent: {
        id: 'evt-0',
        index: 0,
        type: 'variable_declare',
        variable: 'x',
        description: 'Declared variable x',
        location: { line: 1, column: 0 },
        environmentId: null,
        callFrameId: null,
        timestamp: Date.now()
      }
    });

    // Zero calls to upstream Gemini client
    expect(explainSpy).not.toHaveBeenCalled();

    const messages = useAiStore.getState().messages;
    expect(messages.length).toBe(3); // Welcome + User + Assistant

    const userMsg = messages[1];
    expect(userMsg.source).toBe('local');
    expect(userMsg.questionType).toBe('step');

    const aiMsg = messages[2];
    expect(aiMsg.source).toBe('local');
    expect(aiMsg.explanation).toBeDefined();
    expect(aiMsg.explanation?.directExplanation).toContain('Declared variable "x" at line 1');
    expect(useAiStore.getState().isLoading).toBe(false);
  });
});
