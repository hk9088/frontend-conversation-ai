import { useEffect, useState } from 'react';
import { useAudioRecorder } from '../hooks/useAudioRecorder';

interface VoiceRecorderProps {
  onRecorded: (audioBlob: Blob) => Promise<void>;
  disabled?: boolean;
  autoStart?: boolean;
  onRecordingStateChange?: (isRecording: boolean) => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ 
  onRecorded, 
  disabled,
  autoStart = false,
  onRecordingStateChange
}) => {
  const { 
    isRecording, 
    error, 
    startRecording, 
    stopRecording, 
    resetError 
  } = useAudioRecorder({
    onSilenceDetected: async (blob) => {
      console.log('🔇 Silence callback triggered, blob size:', blob.size);
      await onRecorded(blob);
    }
  });

  const [recordingDuration, setRecordingDuration] = useState(0);

  useEffect(() => {
    if (onRecordingStateChange) {
      onRecordingStateChange(isRecording);
    }
  }, [isRecording, onRecordingStateChange]);

  useEffect(() => {
    if (autoStart && !disabled && !isRecording) {
      const timer = setTimeout(() => {
        console.log('🚀 Auto-starting recording in 500ms');
        startRecording();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoStart, disabled, isRecording, startRecording]);

  useEffect(() => {
    let interval: number | null = null;
    
    if (isRecording) {
      setRecordingDuration(0);
      interval = window.setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isRecording]);

  const handleManualStop = async () => {
    try {
      console.log('👆 Manual stop button clicked');
      const blob = await stopRecording();
      console.log('✅ Manual recording stopped, blob size:', blob.size);
      await onRecorded(blob);
    } catch (err) {
      console.error('❌ Failed to process recording:', err);
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div style={{ marginTop: '1rem' }}>
      {error && (
        <div style={{ 
          color: '#dc3545', 
          marginBottom: '1rem',
          padding: '0.75rem',
          backgroundColor: '#f8d7da',
          border: '1px solid #f5c6cb',
          borderRadius: '4px'
        }}>
          <strong>Error:</strong> {error}
          <button 
            onClick={resetError} 
            style={{ 
              marginLeft: '1rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.875rem'
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {!isRecording ? (
        <button onClick={startRecording} disabled={disabled}>
          🎙️ Start Recording
        </button>
      ) : (
        <>
          <button 
            onClick={handleManualStop} 
            style={{ 
              backgroundColor: '#dc3545', 
              color: 'white',
              fontSize: '1.1rem',
              padding: '1rem 2rem',
              fontWeight: '600'
            }}
          >
            ⏹ Stop Recording
          </button>
          
          <div style={{ 
            marginTop: '1rem',
            padding: '1.5rem',
            backgroundColor: '#d4edda',
            border: '2px solid #28a745',
            borderRadius: '8px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '1rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid #c3e6cb'
            }}>
              <p style={{ 
                color: '#155724', 
                margin: 0,
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '1.2rem'
              }}>
                <span style={{ 
                  display: 'inline-block',
                  width: '14px',
                  height: '14px',
                  backgroundColor: '#dc3545',
                  borderRadius: '50%',
                  animation: 'pulse 1.5s ease-in-out infinite'
                }} />
                Recording... {formatDuration(recordingDuration)}
              </p>
            </div>
            
            <div style={{
              backgroundColor: '#fff',
              padding: '1rem',
              borderRadius: '6px',
              marginBottom: '1rem'
            }}>
              <p style={{ 
                color: '#155724', 
                margin: '0 0 0.5rem 0',
                fontSize: '1rem',
                fontWeight: '600'
              }}>
                🎤 Speak your answer now
              </p>
              <p style={{ 
                color: '#666', 
                margin: 0,
                fontSize: '0.9rem'
              }}>
                The recording will automatically stop 2 seconds after you finish speaking
              </p>
            </div>

            <div style={{
              backgroundColor: '#e7f3ff',
              padding: '1rem',
              borderRadius: '6px',
              border: '1px solid #b3d9ff',
              marginBottom: '1rem'
            }}>
              <p style={{ 
                color: '#004085', 
                margin: '0 0 0.5rem 0',
                fontSize: '0.9rem',
                fontWeight: '600'
              }}>
                📊 Check browser console (F12) for debug info:
              </p>
              <ul style={{
                margin: 0,
                paddingLeft: '1.5rem',
                color: '#004085',
                fontSize: '0.85rem'
              }}>
                <li>Energy levels (should be {'>'} 5 when speaking)</li>
                <li>Silence detection status</li>
                <li>Recording duration</li>
              </ul>
            </div>

            <div style={{
              backgroundColor: '#fff3cd',
              padding: '0.75rem',
              borderRadius: '6px',
              border: '1px solid #ffc107'
            }}>
              <p style={{ 
                color: '#856404', 
                margin: 0,
                fontSize: '0.85rem',
                textAlign: 'center'
              }}>
                💡 If auto-stop doesn't work, click the red "Stop Recording" button above
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};