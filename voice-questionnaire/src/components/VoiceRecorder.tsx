import { useAudioRecorder } from '../hooks/useAudioRecorder';

interface VoiceRecorderProps {
  onRecorded: (audioBlob: Blob) => Promise<void>;
  disabled?: boolean;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ onRecorded, disabled }) => {
  const { isRecording, error, startRecording, stopRecording, resetError } = useAudioRecorder();

  const handleStop = async () => {
    try {
      const blob = await stopRecording();
      await onRecorded(blob);
    } catch (err) {
      console.error('Failed to process recording:', err);
    }
  };

  return (
    <div style={{ marginTop: '1rem' }}>
      {error && (
        <div style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
          <button onClick={resetError} style={{ marginLeft: '1rem' }}>
            Dismiss
          </button>
        </div>
      )}

      {!isRecording ? (
        <button onClick={startRecording} disabled={disabled}>
          🎙️ Start Recording
        </button>
      ) : (
        <button onClick={handleStop} style={{ backgroundColor: '#dc3545', color: 'white' }}>
          ⏹ Stop & Submit
        </button>
      )}

      {isRecording && (
        <p style={{ color: '#28a745', marginTop: '0.5rem', fontWeight: 'bold' }}>
          🔴 Recording in progress...
        </p>
      )}
    </div>
  );
};
