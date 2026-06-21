"use client";

import { useEffect, useRef, useState } from "react";
import { stripEmphasis } from "@/lib/markdown";

// ---- Minimal Web Speech API typings (not in the standard DOM lib) ----
interface SpeechRecognitionAlt {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlt;
  isFinal: boolean;
}
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechRecognitionResult };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const LANG = "en-AU";

export function useVoiceSupport() {
  const [support, setSupport] = useState({ stt: false, tts: false });
  useEffect(() => {
    setSupport({
      stt: getRecognitionCtor() !== null,
      tts: typeof window !== "undefined" && "speechSynthesis" in window,
    });
  }, []);
  return support;
}

// ---- Mic dictation button: appends finalised speech to a field ----
export function MicButton({
  onTranscript,
  small,
}: {
  onTranscript: (text: string) => void;
  small?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
    };
  }, []);

  function toggle() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = LANG;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) {
          const text = result[0].transcript.trim();
          if (text) onTranscript(text);
        }
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`icon-btn ${small ? "icon-btn-sm" : ""} ${listening ? "icon-btn-rec" : ""}`}
      aria-pressed={listening}
      aria-label={listening ? "Stop dictation" : "Dictate with microphone"}
      title={listening ? "Stop dictation" : "Dictate with microphone"}
    >
      {listening ? (
        <>
          <span className="rec-dot" /> Listening…
        </>
      ) : (
        <>🎤 Dictate</>
      )}
    </button>
  );
}

// Per-session cache of generated audio (object URLs), keyed by text, so reading
// the same question twice doesn't re-bill ElevenLabs.
const audioCache = new Map<string, string>();

type SpeakState = "idle" | "loading" | "playing";

// ---- Speaker button: reads text aloud via ElevenLabs, with a browser fallback ----
export function SpeakButton({ text, label }: { text: string; label?: string }) {
  const [state, setState] = useState<SpeakState>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Drop markdown markers so "*how*" isn't read as "asterisk how asterisk".
  const speakText = stripEmphasis(text);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function stop() {
    audioRef.current?.pause();
    audioRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setState("idle");
  }

  // Last resort if ElevenLabs is unconfigured or errors.
  function browserFallback() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setState("idle");
      return;
    }
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(speakText);
    utt.lang = LANG;
    utt.rate = 0.95;
    utt.onend = () => setState("idle");
    utt.onerror = () => setState("idle");
    setState("playing");
    window.speechSynthesis.speak(utt);
  }

  async function playElevenLabs() {
    setState("loading");
    try {
      let url = audioCache.get(speakText);
      if (!url) {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: speakText }),
        });
        if (!res.ok) throw new Error(`tts ${res.status}`);
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        audioCache.set(speakText, url);
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setState("idle");
      audio.onerror = () => browserFallback();
      await audio.play();
      setState("playing");
    } catch {
      browserFallback();
    }
  }

  function toggle() {
    if (state === "playing" || state === "loading") {
      stop();
      return;
    }
    playElevenLabs();
  }

  const cls =
    state === "playing" || state === "loading" ? "icon-btn-play" : "";
  return (
    <button
      type="button"
      onClick={toggle}
      className={`icon-btn icon-btn-sm ${cls}`}
      aria-pressed={state !== "idle"}
      aria-label={state === "idle" ? label ?? "Read aloud" : "Stop reading"}
      title={state === "idle" ? label ?? "Read aloud" : "Stop reading"}
    >
      {state === "loading" ? (
        <>
          <span className="rec-dot" /> Loading…
        </>
      ) : state === "playing" ? (
        <>◼ Stop</>
      ) : (
        <>🔊 {label ?? "Read aloud"}</>
      )}
    </button>
  );
}
