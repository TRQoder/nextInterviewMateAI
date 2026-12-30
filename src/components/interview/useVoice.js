import { useEffect, useRef, useState } from "react";

export function useVoice(append, video, id) {
  const state = useRef({ token: 0 });
  const s = state.current;
  const [status, setStatus] = useState("idle");
  const [notice, setNotice] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [gender, setGender] = useState("female");
  const recording = status === "recording";
  function release() {
    clearTimeout(s.limit);
    s.stream?.getTracks().forEach((t) => t.stop());
    s.stream = null;
    s.rec = null;
  }
  function discard(reason = "") {
    s.token++;
    s.controller?.abort();
    s.blob = null;
    release();
    if (!s.dead) {
      setStatus("idle");
      setNotice(reason);
    }
  }
  async function upload() {
    const token = ++s.token;
    const controller = new AbortController();
    s.controller = controller;
    const timer = setTimeout(() => controller.abort(), 36000);
    setStatus("sending");
    setNotice("Transcribing…");
    try {
      const r = await fetch("/api/interview/transcribe", {
        method: "POST",
        body: s.blob,
        headers: { "x-interview-id": id },
        signal: controller.signal,
      });
      const data = await r.json().catch(() => ({}));
      if (token !== s.token) return;
      if (r.status === 401) {
        discard("Session expired. Sign in again.");
        return;
      }
      if (!r.ok || !data.text) {
        setStatus("failed");
        setNotice(data.message || "Transcription failed.");
        return;
      }
      append(data.text);
      discard("Transcript added. Check it before submitting.");
    } catch {
      if (token === s.token) {
        setStatus("failed");
        setNotice("Connection failed. Your clip is available to retry.");
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function finishRecording() {
    clearTimeout(s.limit);
    if (s.rec?.state === "recording") {
      setStatus("sending");
      setNotice("Finishing recording…");
      s.rec.stop();
    }
  }
  async function toggleMic() {
    if (recording) return finishRecording();
    if (status !== "idle" || s.finish) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
      return setNotice("Use HTTPS or localhost and enable your microphone.");
    const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(
      (t) => window.MediaRecorder?.isTypeSupported?.(t),
    );
    if (!mimeType)
      return setNotice("Audio recording unavailable. Type instead.");
    const token = ++s.token;
    setStatus("asking");
    setNotice("Allow microphone access…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (token !== s.token) return stream.getTracks().forEach((t) => t.stop());
      s.stream = stream;
      const rec = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 48000,
      });
      s.rec = rec;
      const chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onerror = () => {
        if (token === s.token)
          discard("Recording failed. Check your microphone.");
      };
      rec.onstop = () => {
        if (token !== s.token) return;
        release();
        s.blob = new Blob(chunks, { type: mimeType.split(";")[0] });
        if (s.blob.size < 128) return discard("Clip too short. Try again.");
        upload();
      };
      rec.start();
      setStatus("recording");
      setNotice("Recording • Tap Stop to transcribe");
      s.limit = setTimeout(finishRecording, 180000);
    } catch (e) {
      if (token === s.token)
        discard(
          e.name === "NotAllowedError"
            ? "Allow mic access in site settings and your OS."
            : "Mic unavailable. Check the input device and retry.",
        );
    }
  }
  function skip() {
    s.finish?.();
  }
  function speak(text) {
    skip();
    return new Promise((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance || !text?.trim()) {
        setNotice("Audio unavailable. Read the question on screen.");
        return resolve();
      }
      let timer;
      const finish = (reason) => {
        if (s.finish !== finish) return;
        s.finish = null;
        clearTimeout(timer);
        video.current?.pause();
        if (!s.dead) {
          setSubtitle("");
          if (reason)
            setNotice("Audio unavailable. Tap Replay or continue with text.");
        }
        synth.cancel();
        resolve();
      };
      s.finish = finish;
      setSubtitle(text);
      setNotice("");
      try {
        const voices = synth.getVoices().filter((v) => /^en/i.test(v.lang));
        const voice =
          voices.find((v) => v.lang === "en-IN" && v.localService) ||
          voices.find((v) => v.localService) ||
          voices[0];
        setGender(
          /\b(david|mark|male|ravi)\b/i.test(voice?.name || "")
            ? "male"
            : "female",
        );
        const utter = new SpeechSynthesisUtterance(text);
        s.utter = utter;
        if (voice) utter.voice = voice;
        utter.lang = voice?.lang || "en-IN";
        utter.onstart = () => {
          if (s.finish !== finish) return;
          clearTimeout(timer);
          timer = setTimeout(
            () => finish(true),
            Math.max(12000, text.length * 125),
          );
          video.current?.play()?.catch(() => {});
        };
        utter.onend = () => finish();
        utter.onerror = () => finish(true);
        timer = setTimeout(() => finish(true), 4500);
        synth.resume?.();
        synth.speak(utter);
      } catch {
        finish(true);
      }
    });
  }

  useEffect(() => {
    s.dead = false;
    const hide = () => {
      if (!document.hidden) return;
      if (s.rec) discard("Mic off. Unsent clip discarded when tab was hidden.");
      else if (!s.blob) discard();
      skip();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      s.dead = true;
      discard();
      skip();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  return {
    status,
    recording,
    notice,
    subtitle,
    gender,
    toggleMic,
    skip,
    speak,
    discard,
    finishRecording,
    retry: upload,
  };
}
