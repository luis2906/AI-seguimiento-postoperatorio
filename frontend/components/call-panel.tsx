"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { fetchSummary, sendTurn, type CallResponse, type SummaryResponse } from "@/lib/api";

type SpeechRecognitionType = typeof window.SpeechRecognition | typeof window.webkitSpeechRecognition;

function getSpeechRecognition(): SpeechRecognitionType | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function CallPanel() {
  const [sessionId, setSessionId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<CallResponse | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [status, setStatus] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<InstanceType<NonNullable<SpeechRecognitionType>> | null>(null);
  const lastSpokenRef = useRef<string>("");
  const recognitionAvailable = useMemo(() => getSpeechRecognition() !== null, []);

  useEffect(() => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "es-ES";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      setMessage(transcript.trim());
      setStatus("Audio reconocido en el navegador");
    };

    recognition.onerror = () => {
      setStatus("No se pudo capturar audio del navegador");
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
    };
  }, []);

  const startRecording = async () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setStatus("Este navegador no soporta reconocimiento de voz");
      return;
    }

    try {
      setStatus("Escuchando desde el navegador...");
      recognition.start();
      setIsRecording(true);
    } catch {
      setStatus("No se pudo iniciar el micrófono");
    }
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  };

  const speak = (text: string) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-ES";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setStatus("Reproduciendo respuesta por voz");
    utterance.onend = () => setStatus("Respuesta reproducida");
    window.speechSynthesis.speak(utterance);
  };

  const submitTurn = async () => {
    if (!message.trim()) {
      return;
    }

    setIsProcessing(true);
    setStatus("Procesando turno con Ollama...");

    try {
      const data = await sendTurn({
        session_id: sessionId || null,
        patient_id: patientId || null,
        message,
      });
      setResult(data);
      setSessionId(data.session_id);
      setStatus("Respuesta recibida");

      if (data.answer && data.answer !== lastSpokenRef.current) {
        lastSpokenRef.current = data.answer;
        speak(data.answer);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setIsProcessing(false);
    }
  };

  const loadSummary = async () => {
    if (!sessionId.trim()) {
      return;
    }

    try {
      const data = await fetchSummary(sessionId);
      setSummary(data);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Error desconocido");
    }
  };

  const severityClass =
    result?.severity === "rojo"
      ? "badge-red"
      : result?.severity === "amarillo"
        ? "badge-yellow"
        : "badge-green";

  return (
    <section className="panel">
      <div className="panel-header">
        <span className="eyebrow">Llamada de producción</span>
        <h2 className="section-title">Interfaz de conversación clínica por voz</h2>
        <p className="section-copy">
          Habla desde el navegador, el texto se envía al backend con Ollama y la respuesta se reproduce con voz en el mismo navegador.
        </p>
      </div>
      <div className="panel-body stack">
        <div className="card-grid">
          <input className="input" placeholder="Session ID" value={sessionId} onChange={(event) => setSessionId(event.target.value)} />
          <input className="input" placeholder="Patient ID" value={patientId} onChange={(event) => setPatientId(event.target.value)} />
        </div>

        <div className="card stack">
          <div className="button-row">
            {!isRecording ? (
              <button className="button button-primary" onClick={startRecording} type="button" disabled={isProcessing || !recognitionAvailable}>
                🎙️ Hablar
              </button>
            ) : (
              <button className="button button-danger" onClick={stopRecording} type="button">
                ⏹️ Detener
              </button>
            )}
            <button className="button button-ghost" onClick={() => speak(result?.answer ?? message)} type="button" disabled={!result?.answer && !message.trim()}>
              🔊 Reproducir
            </button>
          </div>
          <textarea
            className="textarea"
            placeholder="Lo que digas aquí aparecerá transcrito, o escribe manualmente..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="button-row">
          <button className="button button-primary" onClick={submitTurn} type="button" disabled={!message.trim() || isProcessing}>
            Enviar turno
          </button>
          <button className="button button-ghost" onClick={loadSummary} type="button">
            Ver resumen
          </button>
        </div>

        {status ? <div className="badge">{status}</div> : null}

        {result ? (
          <div className="card stack">
            <div className="button-row">
              <span className={`badge ${severityClass}`}>Severidad: {result.severity}</span>
              <span className="badge">Escalar: {result.escalation ? "sí" : "no"}</span>
              <span className="badge">Session ID: {result.session_id}</span>
            </div>
            <p>{result.answer}</p>
            {result.sources.length > 0 ? (
              <div className="stack">
                <strong>Fuentes recuperadas</strong>
                <pre className="card mono" style={{ margin: 0, overflowX: "auto" }}>
                  {JSON.stringify(result.sources, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}

        {summary ? (
          <div className="card stack">
            <strong>Resumen de llamada</strong>
            <pre className="card mono" style={{ margin: 0, overflowX: "auto" }}>
              {JSON.stringify(summary, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </section>
  );
}
"use client";

import { useState, useRef, useEffect } from "react";

import { fetchSummary, sendTurn, speechToText, textToSpeech, type CallResponse, type SummaryResponse } from "@/lib/api";

export function CallPanel() {
  const [sessionId, setSessionId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<CallResponse | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [status, setStatus] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const audioPlayer = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioPlayer.current = new Audio();
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        audioChunks.current.push(event.data);
      };

      mediaRecorder.current.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/wav" });
        await processAudio(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);
      setStatus("Grabando...");
    } catch (error) {
      setStatus("Error al acceder al micrófono");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    try {
      setStatus("Transcribiendo audio...");
      const text = await speechToText(audioBlob);
      setMessage(text);
      setStatus("Audio transcrito");
    } catch (error) {
      setStatus("Error al transcribir audio");
    }
  };

  const submitTurn = async () => {
    if (!message.trim()) return;
    setIsProcessing(true);
    setStatus("Procesando turno...");
    try {
      const data = await sendTurn({
        session_id: sessionId || null,
        patient_id: patientId || null,
        message,
      });
      setResult(data);
      setSessionId(data.session_id);
      setStatus("Respuesta lista");
      
      // Auto-play response as speech
      await playResponse(data.answer);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Error desconocido");
    } finally {
      setIsProcessing(false);
    }
  };

  const playResponse = async (text: string) => {
    try {
      setStatus("Generando audio...");
      const audioBlob = await textToSpeech(text);
      const url = URL.createObjectURL(audioBlob);
      if (audioPlayer.current) {
        audioPlayer.current.src = url;
        await audioPlayer.current.play();
        setStatus("Reproduciendo respuesta");
      }
    } catch (error) {
      setStatus("Error al generar audio");
    }
  };

  const loadSummary = async () => {
    if (!sessionId.trim()) return;
    try {
      const data = await fetchSummary(sessionId);
      setSummary(data);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Error desconocido");
    }
  };

  const severityClass =
    result?.severity === "rojo"
      ? "badge-red"
      : result?.severity === "amarillo"
        ? "badge-yellow"
        : "badge-green";

  return (
    <section className="panel">
      <div className="panel-header">
        <span className="eyebrow">Llamada de producción</span>
        <h2 className="section-title">Interfaz de conversación clínica con voz</h2>
        <p className="section-copy">
          Aquí grabas la llamada del paciente con tu voz, el agente responde con LLM en tiempo real y escuchas la respuesta en voz.
        </p>
      </div>
      <div className="panel-body stack">
        <div className="card-grid">
          <input className="input" placeholder="Session ID" value={sessionId} onChange={(event) => setSessionId(event.target.value)} />
          <input className="input" placeholder="Patient ID" value={patientId} onChange={(event) => setPatientId(event.target.value)} />
        </div>

        <div className="card stack">
          <div className="button-row">
            {!isRecording ? (
              <button className="button button-primary" onClick={startRecording} type="button" disabled={isProcessing}>
                🎙️ Grabar audio
              </button>
            ) : (
              <button className="button button-danger" onClick={stopRecording} type="button">
                ⏹️ Detener grabación
              </button>
            )}
          </div>
          <textarea
            className="textarea"
            placeholder="El texto transcrito aparecerá aquí, o escribe manualmente..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="button-row">
          <button className="button button-primary" onClick={submitTurn} type="button" disabled={!message.trim() || isProcessing}>
            Enviar turno
          </button>
          <button className="button button-ghost" onClick={loadSummary} type="button">
            Ver resumen
          </button>
        </div>

        {status ? <div className="badge">{status}</div> : null}

        {result ? (
          <div className="card stack">
            <div className="button-row">
              <span className={`badge ${severityClass}`}>Severidad: {result.severity}</span>
              <span className="badge">Escalar: {result.escalation ? "sí" : "no"}</span>
              <span className="badge">Session ID: {result.session_id}</span>
              <button className="button button-small" onClick={() => result.answer && playResponse(result.answer)} type="button">
                🔊 Reproducir respuesta
              </button>
            </div>
            <p>{result.answer}</p>
            {result.sources.length > 0 ? (
              <div className="stack">
                <strong>Fuentes recuperadas</strong>
                <pre className="card mono" style={{ margin: 0, overflowX: "auto" }}>
                  {JSON.stringify(result.sources, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}

        {summary ? (
          <div className="card stack">
            <strong>Resumen de llamada</strong>
            <pre className="card mono" style={{ margin: 0, overflowX: "auto" }}>
              {JSON.stringify(summary, null, 2)}
            </pre>
          </div>
        ) : null}
      </div>
    </section>
  );
}
