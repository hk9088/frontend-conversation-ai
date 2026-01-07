import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuestionnaire } from '../hooks/useQuestionnaire';
import { QuestionDisplay } from './QuestionDisplay';
import { AudioPlayer } from './AudioPlayer';
import { VoiceRecorder } from './VoiceRecorder';
import { LoadingSpinner } from './LoadingSpinner';
import { ResponseSubmissionResult } from '../types/questionnaire';
import { apiClient } from '../services/QuestionnaireApiClient';

export const QuestionnairePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    sessionId,
    question,
    completed,
    loading,
    error,
    totalQuestions,
    currentQuestionNumber,
    lastTranscript,
    submitResponse,
    resetError,
  } = useQuestionnaire();

  const [hasStarted, setHasStarted] = useState(false);
  const [processingResponse, setProcessingResponse] = useState(false);
  const [lastResult, setLastResult] = useState<ResponseSubmissionResult | null>(null);
  const [audioEnded, setAudioEnded] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingKey, setRecordingKey] = useState(0);
  const [retryAudioUrl, setRetryAudioUrl] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  // Track if we should play the question audio
  const [shouldPlayQuestion, setShouldPlayQuestion] = useState(true);

  // Reset shouldPlayQuestion when question changes (moving to next question)
  useEffect(() => {
    if (question) {
      setShouldPlayQuestion(true);
      setAudioEnded(false);
    }
  }, [question?.id]);

  // Navigate to success page when completed
  useEffect(() => {
    if (completed && sessionId) {
      const timer = setTimeout(() => {
        navigate(`/success?sessionId=${sessionId}`);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [completed, sessionId, navigate]);

  const handleStart = () => setHasStarted(true);

  const handleCancel = async () => {
    if (!sessionId || isCancelling) return;
    
    if (!window.confirm('Are you sure you want to cancel the questionnaire?')) {
      return;
    }

    setIsCancelling(true);
    try {
      await apiClient.cancelSession(sessionId);
      navigate(`/failed?sessionId=${sessionId}`);
    } catch (err) {
      console.error('Failed to cancel session:', err);
      setIsCancelling(false);
    }
  };

  const handleQuestionAudioEnded = useCallback(() => {
    setAudioEnded(true);
  }, []);

  const handleRetryAudioEnded = useCallback(() => {
    // After retry message, go directly to recording (don't replay question)
    setRetryAudioUrl(null);
    setShouldPlayQuestion(false); // Don't play question again
    setAudioEnded(true); // Allow recording to start immediately
    setRecordingKey((prev) => prev + 1);
  }, []);

  const handleRecorded = async (audioBlob: Blob) => {
    if (audioBlob.size < 1000) return;

    setProcessingResponse(true);
    setLastResult(null);
    setAudioEnded(false);
    setRetryAudioUrl(null);

    try {
      const result = await submitResponse(audioBlob);
      setLastResult(result);

      if (result.status === 'RETRY' && result.retryMessage && sessionId) {
        // Play retry message then go to recording without replaying question
        const retryBlob = await apiClient.getRetryAudio(sessionId, result.retryMessage);
        const url = URL.createObjectURL(retryBlob);
        setRetryAudioUrl(url);
      } else {
        // Success: move to next question (shouldPlayQuestion will reset via useEffect)
        setRecordingKey((prev) => prev + 1);
      }
    } catch (err) {
      console.error('Submit failed:', err);
    } finally {
      setProcessingResponse(false);
    }
  };

  const handleRecordingStateChange = useCallback((recording: boolean) => {
    setIsRecording(recording);
  }, []);

  useEffect(() => {
    return () => {
      if (retryAudioUrl) URL.revokeObjectURL(retryAudioUrl);
    };
  }, [retryAudioUrl]);

  if (loading && !sessionId) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}>
        <LoadingSpinner message="Starting questionnaire..." />
        <p style={{ marginTop: '1rem', color: '#666' }}>Please wait while we prepare your health questionnaire</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}>
        <div style={{ padding: '2rem', backgroundColor: '#f8d7da', border: '1px solid #f5c6cb', borderRadius: '8px' }}>
          <h2 style={{ color: '#dc3545' }}>⚠️ Error</h2>
          <p>{error}</p>
          <button onClick={resetError}>Try Again</button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}>
        <div style={{
          padding: '3rem 2rem',
          backgroundColor: '#d4edda',
          border: '2px solid #28a745',
          borderRadius: '8px',
        }}>
          <div style={{ fontSize: '4rem' }}>✅</div>
          <h2 style={{ color: '#28a745' }}>Questionnaire Completed Successfully</h2>
          <p style={{ color: '#155724' }}>Thank you for completing the health questionnaire.</p>
          <LoadingSpinner message="Redirecting to results..." />
        </div>
      </div>
    );
  }

  if (!question || !sessionId) return <LoadingSpinner />;

  if (!hasStarted) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}>
        <div style={{
          padding: '3rem 2rem',
          backgroundColor: '#ffffff',
          border: '2px solid #007bff',
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '1.5rem' }}>🎤</div>
          <h1 style={{ color: '#007bff' }}>Health Questionnaire</h1>
          <p style={{ fontSize: '1.1rem', color: '#666', lineHeight: '1.8', marginBottom: '2rem' }}>
            This questionnaire will ask you {totalQuestions} questions about your health.
          </p>
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '1.5rem',
            borderRadius: '8px',
            marginBottom: '2rem',
            textAlign: 'left'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#333' }}>How it works:</h3>
           <ul style={{ 
             listStyle: 'none', 
             padding: 0,
             fontSize: '1rem',
             color: '#555'
           }}>
             <li style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
               <span style={{ marginRight: '0.75rem', fontSize: '1.5rem' }}>📊</span>
               Each question will be read aloud automatically
             </li>
             <li style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
               <span style={{ marginRight: '0.75rem', fontSize: '1.5rem' }}>🎙️</span>
               Recording will start automatically after the question
             </li>
             <li style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center' }}>
               <span style={{ marginRight: '0.75rem', fontSize: '1.5rem' }}>⏹️</span>
               Recording stops automatically when you finish speaking
             </li>
             <li style={{ display: 'flex', alignItems: 'center' }}>
               <span style={{ marginRight: '0.75rem', fontSize: '1.5rem' }}>✅</span>
               Your answer is submitted automatically
             </li>
            </ul>
          </div>
          <button onClick={handleStart} style={{
            padding: '1rem 2.5rem',
            fontSize: '1.2rem',
            fontWeight: '600',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}>
            Start Questionnaire
          </button>
          <p style={{ marginTop: '1.5rem', fontSize: '0.9rem', color: '#999' }}>
            Please ensure your microphone is connected and working
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <div style={{ 
        marginBottom: '2rem', 
        paddingBottom: '1rem', 
        borderBottom: '2px solid #e9ecef',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h1>Health Questionnaire</h1>
          <p style={{ color: '#666', margin: 0 }}>Answer each question by speaking clearly after the question is read</p>
        </div>
        <button 
          onClick={handleCancel}
          disabled={isCancelling || processingResponse}
          style={{
            padding: '0.75rem 1.5rem',
            fontSize: '1rem',
            fontWeight: '600',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: isCancelling || processingResponse ? 'not-allowed' : 'pointer',
            opacity: isCancelling || processingResponse ? 0.6 : 1,
          }}
        >
          {isCancelling ? 'Cancelling...' : 'Cancel Questionnaire'}
        </button>
      </div>

      <QuestionDisplay question={question} questionNumber={currentQuestionNumber} totalQuestions={totalQuestions} />

      <div style={{ padding: '1.5rem', backgroundColor: '#f8f9fa', borderRadius: '8px', marginBottom: '1.5rem' }}>
        {/* Retry audio plays first if present */}
        {retryAudioUrl && (
          <div style={{ marginBottom: '1rem' }}>
            <audio src={retryAudioUrl} controls autoPlay onEnded={handleRetryAudioEnded} style={{ width: '100%' }} />
            <p style={{ color: '#856404', fontSize: '0.9rem', marginTop: '0.5rem' }}>🔊 Playing retry message...</p>
          </div>
        )}

        {/* Question audio play when shouldPlayQuestion is true and no retry audio */}
        {shouldPlayQuestion && !retryAudioUrl && (
          <AudioPlayer
            key={`${question.id}-${recordingKey}`}
            sessionId={sessionId}
            questionId={question.id}
            onAudioEnded={handleQuestionAudioEnded}
            autoPlay={true}
          />
        )}

        {/* Recording starts after audio ends */}
        {audioEnded && !processingResponse && !retryAudioUrl && (
          <VoiceRecorder
            key={recordingKey}
            onRecorded={handleRecorded}
            disabled={processingResponse}
            autoStart={true}
            onRecordingStateChange={handleRecordingStateChange}
          />
        )}

        {/* Listening message */}
        {!audioEnded && !retryAudioUrl && !isRecording && (
          <div style={{ padding: '1rem', backgroundColor: '#e7f3ff', border: '1px solid #b3d9ff', borderRadius: '4px', textAlign: 'center' }}>
            <p style={{ color: '#004085' }}>🔊 Please listen to the question...</p>
          </div>
        )}
      </div>

      {processingResponse && (
        <div style={{ padding: '1.5rem', backgroundColor: '#fff3cd', border: '1px solid #ffc107', borderRadius: '8px', textAlign: 'center' }}>
          <LoadingSpinner message="Processing your answer..." />
        </div>
      )}

      {lastResult && lastResult.status === 'RETRY' && (
        <div style={{
          marginTop: '1rem',
          padding: '1.5rem',
          backgroundColor: '#fff3cd',
          border: '2px solid #ffc107',
          borderRadius: '8px',
        }}>
          <p style={{ fontWeight: 'bold', color: '#856404' }}>
            ⚠️ {lastResult.retryMessage || lastResult.message}
          </p>
          {lastResult.transcript && (
            <p style={{ fontStyle: 'italic', color: '#666' }}>We heard: "{lastResult.transcript}"</p>
          )}
        </div>
      )}

      {lastTranscript && lastResult?.status === 'SUCCESS' && (
        <div style={{
          marginTop: '1rem',
          padding: '1.5rem',
        backgroundColor: '#d4edda',
          border: '2px solid #28a745',
          borderRadius: '8px',
        }}>
          <p style={{ color: '#155724' }}>✅ Response recorded: "{lastTranscript}"</p>
        </div>
      )}
    </div>
  );
};