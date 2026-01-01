import { useAudioRecorder } from "../hooks/useAudioRecorder";

interface Props {
  onRecorded: (audio: Blob) => void;
}

export default function VoiceRecorder({ onRecorded }: Props) {
  const { start, stop, recording } = useAudioRecorder();

  async function handleStop() {
    const blob = await stop();
    onRecorded(blob);
  }

  return (
    <div>
      {!recording ? (
        <button onClick={start}>🎙 Start Recording</button>
      ) : (
        <button onClick={handleStop}>⏹ Stop & Submit</button>
      )}
    </div>
  );
}
