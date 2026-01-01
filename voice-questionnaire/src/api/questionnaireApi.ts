import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api/questionnaire",
});

export interface Question {
  id: number;
  text: string;
  categories: string[];
}

export async function startSession() {
  const res = await api.post("/start");
  return res.data.sessionId as string;
}

export async function getCurrentQuestion(sessionId: string) {
  const res = await api.get(`/question/${sessionId}`);
  return res.data;
}

export async function getQuestionAudio(sessionId: string): Promise<Blob> {
  const res = await api.get(`/question/${sessionId}/audio`, {
    responseType: "blob",
  });
  return res.data;
}

export async function sendVoiceResponse(
  sessionId: string,
  audioBlob: Blob
) {
  const formData = new FormData();
  formData.append("audio", audioBlob, "response.wav");

  const res = await api.post(`/response/${sessionId}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return res.data;
}

export async function getSessionResponses(sessionId: string) {
  const res = await api.get(`/responses/${sessionId}`);
  return res.data;
}
