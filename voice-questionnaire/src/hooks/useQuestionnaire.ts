import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/QuestionnaireApiClient';
import { Question, QuestionResponse, ResponseSubmissionResult } from '../types/questionnaire';

interface QuestionnaireState {
  sessionId: string | null;
  question: Question | null;
  completed: boolean;
  loading: boolean;
  error: string | null;
  totalQuestions: number;
  currentQuestionNumber: number;
  lastTranscript: string | null;
  retriesRemaining: number;
}

export const useQuestionnaire = () => {
  const [state, setState] = useState<QuestionnaireState>({
    sessionId: null,
    question: null,
    completed: false,
    loading: true,
    error: null,
    totalQuestions: 0,
    currentQuestionNumber: 0,
    lastTranscript: null,
    retriesRemaining: 3,
  });

  useEffect(() => {
    initializeSession();
  }, []);

  const initializeSession = async () => {
    try {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      const { sessionId } = await apiClient.startSession();
      const questionData = await apiClient.getCurrentQuestion(sessionId);

      setState({
        sessionId,
        question: questionData.question,
        completed: questionData.completed,
        loading: false,
        error: null,
        totalQuestions: questionData.totalQuestions,
        currentQuestionNumber: questionData.currentQuestionNumber,
        lastTranscript: null,
        retriesRemaining: 3,
      });
    } catch (error) {
      console.error('Failed to initialize session:', error);
      setState((prev) => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to start questionnaire',
      }));
    }
  };

  const submitResponse = useCallback(
    async (audioBlob: Blob): Promise<ResponseSubmissionResult> => {
      if (!state.sessionId) {
        throw new Error('No active session');
      }

      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const result = await apiClient.submitVoiceResponse(state.sessionId, audioBlob);

        setState((prev) => ({
          ...prev,
          question: result.nextQuestion,
          completed: result.completed,
          loading: false,
          lastTranscript: result.transcript,
          retriesRemaining: result.retriesRemaining,
          currentQuestionNumber: result.nextQuestion
            ? prev.currentQuestionNumber + 1
            : prev.currentQuestionNumber,
        }));

        return result;
      } catch (error) {
        console.error('Failed to submit response:', error);
        const errorMessage =
          error instanceof Error ? error.message : 'Failed to process response';
        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
        throw error;
      }
    },
    [state.sessionId]
  );

  const resetError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    sessionId: state.sessionId,
    question: state.question,
    completed: state.completed,
    loading: state.loading,
    error: state.error,
    totalQuestions: state.totalQuestions,
    currentQuestionNumber: state.currentQuestionNumber,
    lastTranscript: state.lastTranscript,
    retriesRemaining: state.retriesRemaining,
    submitResponse,
    resetError,
  };
};