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
    retriesRemaining,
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
  const [playingRetry, setPlayingRetry] = useState(false);

  // Handle redirect on completion
  useEffect(() => {
    if (completed && lastResult && sessionId) {
      const redirectTimer = setTimeout(() => {
        if (lastResult.isSuccessful) {
          navigate(`/success?sessionId=${sessionId}`);
        } else {
          navigate(`/failed?sessionId=${sessionId}`);
        }
      }, 2000); // 2 second delay to show completion message

      return () => clearTimeout(redirectTimer);
    }
  }, [completed, lastResult, sessionId, navigate]);

  const handleStart = () => {
    setHasStarted(true);
  };

  const handleAudioEnded = useCallback(() => {
    setAudioEnded(true);
  }, []);

  const handleRetryAudioEnded = useCallback(() => {
    setPlayingRetry(false);
    setAudioEnded(true);
  }, []);

  const handleRecorded = async (audioBlob: Blob) => {
    console.log('handleRecorded called with blob size:', audioBlob.size);
    
    if (audioBlob.size < 1000) {
      console.error('Audio blob too small:', audioBlob.size, 'bytes');
      return;
    }

    setProcessingResponse(true);
    setLastResult(null);
    setAudioEnded(false);
    setRetryAudioUrl(null);

    try {
      const result = await submitResponse(audioBlob);
      console.log('Submit response result:', result);
      setLastResult(result);
      
      if (result.status === 'RETRY' && result.retryMessage && sessionId) {
        // Load retry audio
        try {
          const retryBlob = await apiClient.getRetryAudio(sessionId, result.retryMessage);
          const url = URL.createObjectURL(retryBlob);
          setRetryAudioUrl(url);
          setPlayingRetry(true);
        } catch (err) {
          console.error('Failed to load retry audio:', err);
          setAudioEnded(true); // Fallback to text only
        }
        setRecordingKey(prev => prev + 1);
      }
    } catch (err) {
      console.error('Failed to submit response:', err);
    } finally {
      setProcessingResponse(false);
    }
  };

  const handleRecordingStateChange = useCallback((recording: boolean) => {
    setIsRecording(recording);
  }, []);

  // Cleanup retry audio URL
  useEffect(() => {
    return () => {
      if (retryAudioUrl) {
        URL.revokeObjectURL(retryAudioUrl);
      }
    };
  }, [retryAudioUrl]);

  if (loading && !sessionId) {
    return (
      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        padding: '2rem',
        textAlign: 'center'
      }}>
        <LoadingSpinner message="Starting questionnaire..." />
        <p style={{ marginTop: '1rem', color: '#666' }}>
          Please wait while we prepare your health questionnaire
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        padding: '2rem', 
        textAlign: 'center' 
      }}>
        <div style={{
          padding: '2rem',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          borderRadius: '8px'
        }}>
          <h2 style={{ color: '#dc3545', marginBottom: '1rem' }}>⚠️ Error</h2>
          <p style={{ marginBottom: '1.5rem' }}>{error}</p>
          <button onClick={resetError}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        padding: '2rem', 
        textAlign: 'center' 
      }}>
        <div style={{
          padding: '3rem 2rem',
          backgroundColor: lastResult?.isSuccessful ? '#d4edda' : '#fff3cd',
          border: `2px solid ${lastResult?.isSuccessful ? '#28a745' : '#ffc107'}`,
          borderRadius: '8px'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>
            {lastResult?.isSuccessful ? '✅' : '⚠️'}
          </div>
          <h2 style={{ 
            color: lastResult?.isSuccessful ? '#28a745' : '#856404', 
            marginBottom: '1rem' 
          }}>
            {lastResult?.isSuccessful 
              ? 'Questionnaire Completed Successfully' 
              : 'Questionnaire Incomplete'}
          </h2>
          <p style={{ 
            fontSize: '1.1rem', 
            color: lastResult?.isSuccessful ? '#155724' : '#856404' 
          }}>
            {lastResult?.isSuccessful 
              ? 'Thank you for completing the health questionnaire. Your responses have been recorded successfully.'
              : 'Some questions could not be completed. Redirecting...'}
          </p>
          <div style={{ marginTop: '1rem' }}>
            <LoadingSpinner message="Redirecting to results..." />
          </div>
        </div>
      </div>
    );
  }

  if (!question || !sessionId) {
    return <LoadingSpinner />;
  }

  // Show start screen before beginning
  if (!hasStarted) {
    return (
      <div style={{ 
        maxWidth: '800px', 
        margin: '0 auto', 
        padding: '2rem',
        textAlign: 'center'
      }}>
        <div style={{
          padding: '3rem 2rem',
          backgroundColor: '#ffffff',
          border: '2px solid #007bff',
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '1.5rem' }}>🎤</div>
          <h1 style={{ marginBottom: '1rem', color: '#007bff' }}>
            Health Questionnaire
          </h1>
          <p style={{ 
            fontSize: '1.1rem', 
            color: '#666', 
            marginBottom: '1.5rem',
            lineHeight: '1.8'
          }}>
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
          <button 
            onClick={handleStart}
            style={{
              padding: '1rem 2.5rem',
              fontSize: '1.2rem',
              fontWeight: '600',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#0056b3';
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#007bff';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
            }}
          >
            Start Questionnaire
          </button>
          <p style={{ 
            marginTop: '1.5rem', 
            fontSize: '0.9rem', 
            color: '#999' 
          }}>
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
        borderBottom: '2px solid #e9ecef'
      }}>
        <h1 style={{ marginBottom: '0.5rem' }}>Health Questionnaire</h1>
        <p style={{ color: '#666', fontSize: '0.95rem' }}>
          Answer each question by speaking clearly after the question is read
        </p>
      </div>

      <QuestionDisplay
        question={question}
        questionNumber={currentQuestionNumber}
        totalQuestions={totalQuestions}
      />

      <div style={{
        padding: '1.5rem',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        marginBottom: '1.5rem'
      }}>
        {!playingRetry ? (
          <AudioPlayer 
            key={`${question.id}-${recordingKey}`}
            sessionId={sessionId} 
            questionId={question.id}
            onAudioEnded={handleAudioEnded}
            autoPlay={true}
          />
        ) : (
          retryAudioUrl && (
            <div style={{ marginBottom: '1rem' }}>
              <audio
                src={retryAudioUrl}
                controls
                autoPlay
                onEnded={handleRetryAudioEnded}
                style={{ width: '100%' }}
              />
              <p style={{ color: '#856404', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                🔊 Playing retry message...
              </p>
            </div>
          )
        )}

        {audioEnded && !processingResponse && (
          <VoiceRecorder
            key={recordingKey}
            onRecorded={handleRecorded}
            disabled={processingResponse}
            autoStart={true}
            onRecordingStateChange={handleRecordingStateChange}
          />
        )}

        {!audioEnded && !isRecording && (
          <div style={{
            padding: '1rem',
            backgroundColor: '#e7f3ff',
            border: '1px solid #b3d9ff',
            borderRadius: '4px',
            textAlign: 'center'
          }}>
            <p style={{ color: '#004085', margin: 0 }}>
              📊 Please listen to the question...
            </p>
          </div>
        )}
      </div>

      {processingResponse && (
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#fff3cd',
          border: '1px solid #ffc107',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <LoadingSpinner message="Processing your answer..." />
        </div>
      )}

      {lastResult && lastResult.status === 'RETRY' && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1.5rem',
            backgroundColor: '#fff3cd',
            border: '2px solid #ffc107',
            borderRadius: '8px',
          }}
        >
          <p style={{ 
            fontWeight: 'bold', 
            color: '#856404',
            marginBottom: '0.75rem',
            fontSize: '1.05rem'
          }}>
            ⚠️ {lastResult.retryMessage || lastResult.message}
          </p>
          {lastResult.transcript && (
            <p style={{ 
              fontSize: '0.95rem', 
              color: '#666',
              marginBottom: '0.75rem',
              fontStyle: 'italic'
            }}>
              We heard: "{lastResult.transcript}"
            </p>
          )}
          <p style={{ 
            fontSize: '0.9rem', 
            color: '#856404',
            margin: 0
          }}>
            {retriesRemaining} {retriesRemaining === 1 ? 'attempt' : 'attempts'} remaining
          </p>
        </div>
      )}

      {lastTranscript && lastResult?.status === 'SUCCESS' && (
        <div
          style={{
            marginTop: '1rem',
            padding: '1.5rem',
            backgroundColor: '#d4edda',
            border: '2px solid #28a745',
            borderRadius: '8px',
          }}
        >
          <p style={{ 
            color: '#155724', 
            margin: 0,
            fontSize: '1.05rem'
          }}>
            ✅ Response recorded: "{lastTranscript}"
          </p>
        </div>
      )}
    </div>
  );
};