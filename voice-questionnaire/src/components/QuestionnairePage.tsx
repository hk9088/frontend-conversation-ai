import React, { useState } from 'react';
import { useQuestionnaire } from '../hooks/useQuestionnaire';
import { QuestionDisplay } from './QuestionDisplay';
import { AudioPlayer } from './AudioPlayer';
import { VoiceRecorder } from './VoiceRecorder';
import { LoadingSpinner } from './LoadingSpinner';
import { ResponseSubmissionResult } from '../types/questionnaire';

export const QuestionnairePage: React.FC = () => {
  const {
    sessionId,
    question,
    completed,
    loading,
    error,
    totalQuestions,
    currentQuestionNumber,
    lastTranscript,
    retriesRemaining,
    submitResponse,
    resetError,
  } = useQuestionnaire();

  const [processingResponse, setProcessingResponse] = useState(false);
  const [lastResult, setLastResult] = useState<ResponseSubmissionResult | null>(null);

  const handleRecorded = async (audioBlob: Blob) => {
    setProcessingResponse(true);
    setLastResult(null);

    try {
      const result = await submitResponse(audioBlob);
      setLastResult(result);
    } catch (err) {
      console.error('Failed to submit response:', err);
    } finally {
      setProcessingResponse(false);
    }
  };

  if (loading && !sessionId) {
    return <LoadingSpinner message="Starting questionnaire..." />;
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2 style={{ color: '#dc3545' }}>Error</h2>
        <p>{error}</p>
        <button onClick={resetError} style={{ marginTop: '1rem' }}>
          Try Again
        </button>
      </div>
    );
  }

  if (completed) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2 style={{ color: '#28a745' }}>✅ Questionnaire Completed</h2>
        <p>Thank you for completing the questionnaire. Your responses have been recorded.</p>
      </div>
    );
  }

  if (!question || !sessionId) {
    return <LoadingSpinner />;
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '2rem' }}>Health Questionnaire</h1>

      <QuestionDisplay
        question={question}
        questionNumber={currentQuestionNumber}
        totalQuestions={totalQuestions}
      />

      <AudioPlayer sessionId={sessionId} questionId={question.id} />

      <VoiceRecorder
        onRecorded={handleRecorded}
        disabled={processingResponse}
      />

      {processingResponse && <LoadingSpinner message="Processing your answer..." />}

      {lastResult && lastResult.status === 'RETRY' && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#fff3cd',
            border: '1px solid #ffc107',
            borderRadius: '4px',
          }}
        >
          <p style={{ fontWeight: 'bold', color: '#856404' }}>
            {lastResult.message}
          </p>
          {lastResult.transcript && (
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              You said: "{lastResult.transcript}"
            </p>
          )}
          <p style={{ fontSize: '0.9rem', color: '#856404' }}>
            {retriesRemaining} {retriesRemaining === 1 ? 'attempt' : 'attempts'} remaining
          </p>
        </div>
      )}

      {lastTranscript && lastResult?.status === 'SUCCESS' && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1rem',
            backgroundColor: '#d4edda',
            border: '1px solid #28a745',
            borderRadius: '4px',
          }}
        >
          <p style={{ color: '#155724', margin: 0 }}>
            ✓ Response recorded: "{lastTranscript}"
          </p>
        </div>
      )}
    </div>
  );
};