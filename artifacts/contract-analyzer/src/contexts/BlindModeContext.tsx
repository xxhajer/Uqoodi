import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation } from "wouter";

interface ContractContextData {
  title: string;
  score: number;
  scoreLabel: string;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  highIssues: { title: string; samaRef?: string }[];
  recommendations: string[];
}

interface BlindModeContextType {
  isBlindMode: boolean;
  toggleBlindMode: () => void;
  speak: (text: string, interrupt?: boolean) => void;
  stopSpeaking: () => void;
  repeatLast: () => void;
  isListening: boolean;
  toggleListening: () => void;
  lastCommand: string;
  isSpeechSupported: boolean;
  setContractContext: (data: ContractContextData | null) => void;
  hasPendingSpeech: boolean; // Apple: response waiting to be spoken on next tap
}

const BlindModeContext = createContext<BlindModeContextType>({
  isBlindMode: false,
  toggleBlindMode: () => {},
  speak: () => {},
  stopSpeaking: () => {},
  repeatLast: () => {},
  isListening: false,
  toggleListening: () => {},
  lastCommand: "",
  isSpeechSupported: false,
  setContractContext: () => {},
  hasPendingSpeech: false,
});

const PAGE_NAMES: Record<string, string> = {
  "/dashboard": "لوحة متابعة العقود",
  "/analyze": "تحليل عقد جديد",
  "/contracts": "سجل العقود",
  "/profile": "الملف الشخصي",
  "/": "تسجيل الدخول",
};

const HELP_TEXT =
  "الأوامر المتاحة: الرئيسية — لفتح لوحة التحكم. تحليل عقد — لفتح صفحة التحليل. سجل العقود — لعرض العقود. اقرأ التقرير — لقراءة نتائج العقد. اشرح المخاطر — لشرح تفاصيل المخاطر. درجة الامتثال — لسماع درجة الامتثال. كرر — لتكرار آخر جملة. ارجع — للعودة للصفحة السابقة. وقف — لإيقاف الكلام. مساعدة — لسماع هذه القائمة.";

// ─── detect Apple/Safari once (module level, never changes) ───────────────────
const IS_APPLE_SAFARI =
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    /^((?!chrome|android).)*safari/i.test(navigator.userAgent));

export function BlindModeProvider({ children }: { children: React.ReactNode }) {
  const [isBlindMode, setIsBlindMode] = useState(
    () => localStorage.getItem("blind-mode") === "true"
  );
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState("");
  const [hasPendingSpeech, setHasPendingSpeech] = useState(false);
  const [location, setLocation] = useLocation();

  const lastSpokenRef = useRef("");
  const recognitionRef = useRef<any>(null);
  const contractContextRef = useRef<ContractContextData | null>(null);
  const locationRef = useRef(location);
  const resumeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Apple-specific: text waiting to be spoken on the next user gesture (mic tap)
  const pendingSpeechRef = useRef("");

  // Load voices — iOS returns [] until voiceschanged fires
  useEffect(() => {
    const load = () => {
      voicesRef.current = window.speechSynthesis?.getVoices() ?? [];
    };
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", load);
  }, []);

  const isSpeechSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  // ─── build utterance (voice-safe for Apple) ──────────────────────────────────
  const buildUtterance = useCallback((text: string): SpeechSynthesisUtterance => {
    const utter = new SpeechSynthesisUtterance(text);
    const hasArabic = /[\u0600-\u06FF]/.test(text);
    const voices = voicesRef.current;
    const preferred = voices.find((v) =>
      hasArabic ? v.lang.startsWith("ar") : v.lang.startsWith("en")
    );
    if (preferred) {
      utter.voice = preferred;
      utter.lang = preferred.lang;
    } else if (!IS_APPLE_SAFARI) {
      utter.lang = hasArabic ? "ar-SA" : "en-US";
    }
    // On Apple with no matching voice: leave lang unset → system default speaks
    utter.rate = 1.05;
    utter.pitch = 1;
    return utter;
  }, []);

  // ─── speak (SYNCHRONOUS user-gesture path) ───────────────────────────────────
  // Must ONLY be called from direct user-gesture context on Apple (mic button click).
  // For Apple async responses, use queueForApple() instead.
  const speakNow = useCallback((text: string, cancel = true) => {
    if (!text || !window.speechSynthesis) return;
    if (cancel) window.speechSynthesis.cancel();
    lastSpokenRef.current = text;
    window.speechSynthesis.speak(buildUtterance(text));
  }, [buildUtterance]);

  // ─── speak (public API — handles Apple vs non-Apple) ─────────────────────────
  const speak = useCallback((text: string, interrupt = true) => {
    if (!text) return;
    lastSpokenRef.current = text;

    if (IS_APPLE_SAFARI) {
      // On Apple ALL async speak() calls go to pending — never call speechSynthesis
      // from async context. It will be played on the next mic-button press.
      pendingSpeechRef.current = text;
      setHasPendingSpeech(true);
      return;
    }

    if (!window.speechSynthesis) return;
    if (interrupt) window.speechSynthesis.cancel();
    window.speechSynthesis.speak(buildUtterance(text));
  }, [buildUtterance]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis?.cancel();
    if (IS_APPLE_SAFARI) {
      pendingSpeechRef.current = "";
      setHasPendingSpeech(false);
    }
  }, []);

  const repeatLast = useCallback(() => {
    if (lastSpokenRef.current) speak(lastSpokenRef.current);
  }, [speak]);

  const setContractContext = useCallback((data: ContractContextData | null) => {
    contractContextRef.current = data;
  }, []);

  // ─── voice command handler ────────────────────────────────────────────────────
  const handleVoiceCommand = useCallback(
    (transcript: string) => {
      const t = transcript.toLowerCase().trim();
      setLastCommand(transcript);

      if (/^(الرئيسية|داشبورد|افتح الرئيسية|open dashboard|go to dashboard)$/.test(t)) {
        speak("جاري فتح الرئيسية");
        setLocation("/dashboard");
      } else if (/^(تحليل عقد|افتح التحليل|analyze contract|open analyze)$/.test(t)) {
        speak("جاري فتح صفحة تحليل العقود");
        setLocation("/analyze");
      } else if (/^(سجل العقود|افتح العقود|open contracts|go to contracts)$/.test(t)) {
        speak("جاري فتح سجل العقود");
        setLocation("/contracts");
      } else if (/^(الملف الشخصي|open profile|go to profile)$/.test(t)) {
        speak("جاري فتح الملف الشخصي");
        setLocation("/profile");
      } else if (/^(ارجع|رجوع|go back|back)$/.test(t)) {
        speak("جاري الرجوع");
        history.back();
      } else if (/^(وقف|توقف|stop|اسكت|صه)$/.test(t)) {
        stopSpeaking();
      } else if (/^(كرر|أعد|repeat|كرر الكلام|أعد الكلام)$/.test(t)) {
        repeatLast();
      } else if (/اقرأ التقرير|اقرئ التقرير|read report|show report/.test(t)) {
        const ctx = contractContextRef.current;
        if (ctx) {
          speak(
            `تقرير العقد: ${ctx.title}. درجة الامتثال ${ctx.score} بالمائة — ${ctx.scoreLabel}. المخاطر العالية: ${ctx.highCount}، المتوسطة: ${ctx.mediumCount}، المنخفضة: ${ctx.lowCount}.`
          );
        } else {
          speak("لا توجد بيانات عقد محمّلة. يرجى فتح عقد من سجل العقود أولاً.");
        }
      } else if (/اشرح المخاطر|شرح المخاطر|explain risks|show risks/.test(t)) {
        const ctx = contractContextRef.current;
        if (ctx) {
          let riskText = `تفاصيل المخاطر للعقد: ${ctx.title}. `;
          riskText += `يوجد ${ctx.highCount} مخاطر عالية تتطلب تعديل فوري`;
          if (ctx.highIssues.length > 0) {
            riskText += `: ${ctx.highIssues.slice(0, 3).map((i) => i.title).join("، ")}`;
          }
          riskText += `. يوجد ${ctx.mediumCount} مخاطر متوسطة تحتاج مراجعة، و${ctx.lowCount} ملاحظات عامة.`;
          speak(riskText);
        } else {
          speak("لا توجد بيانات عقد حالية. يرجى فتح عقد أولاً من سجل العقود.");
        }
      } else if (/درجة الامتثال|الامتثال|compliance score|score/.test(t)) {
        const ctx = contractContextRef.current;
        if (ctx) {
          speak(`درجة امتثال العقد: ${ctx.score} بالمائة. التقييم: ${ctx.scoreLabel}.`);
        } else {
          speak("لا توجد بيانات عقد حالية.");
        }
      } else if (/توصي|توصيات|اقري التوصيات|قري التوصيات|اقرأ التوصيات|الإجراءات المقترحة|recommend|actions/.test(t)) {
        const ctx = contractContextRef.current;
        if (ctx && ctx.recommendations.length > 0) {
          const lines = ctx.recommendations.map((r, i) => `التوصية ${i + 1}: ${r}`).join(". ");
          speak(`يوجد ${ctx.recommendations.length} توصيات لهذا العقد. ${lines}.`);
        } else {
          speak("لا توجد توصيات حالية.");
        }
      } else if (/مساعدة|help|الأوامر|commands/.test(t)) {
        speak(HELP_TEXT);
      } else if (/تسجيل الخروج|logout|خروج/.test(t)) {
        speak("جاري تسجيل الخروج");
        window.dispatchEvent(new CustomEvent("blind-mode:logout"));
      }
      // ── AI assistant ───────────────────────────────────────────────────────────
      else {
        const ctx = contractContextRef.current;

        // Non-Apple: cancel existing and say "لحظة" immediately
        if (!IS_APPLE_SAFARI) window.speechSynthesis?.cancel();
        speak("جاري البحث عن إجابة…");

        let buffer = "";

        fetch("/api/voice/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: transcript, contractContext: ctx ?? null }),
        })
          .then((r) => {
            if (!r.body) throw new Error("no stream");
            const reader = r.body.getReader();
            const decoder = new TextDecoder();

            const pump = (): Promise<void> =>
              reader.read().then(({ done, value }) => {
                if (done) {
                  if (buffer.trim()) {
                    speak(buffer); // Apple: → pending; non-Apple: → speaks now
                  }
                  return;
                }

                const raw = decoder.decode(value, { stream: true });
                for (const line of raw.split("\n")) {
                  const ln = line.trim();
                  if (!ln.startsWith("data:")) continue;
                  const payload = ln.slice(5).trim();
                  if (payload === "[DONE]") {
                    if (buffer.trim()) speak(buffer);
                    buffer = "";
                    return;
                  }
                  try {
                    const parsed = JSON.parse(payload) as { chunk?: string; error?: string };
                    if (parsed.error) { speak("حدث خطأ في المساعد الصوتي."); return; }
                    if (parsed.chunk) {
                      buffer += parsed.chunk;

                      if (!IS_APPLE_SAFARI) {
                        // Non-Apple: stream sentence-by-sentence
                        const boundaryRe = /([^.!?،\n]*[.!?،\n])/g;
                        let match: RegExpExecArray | null;
                        let lastIdx = 0;
                        while ((match = boundaryRe.exec(buffer)) !== null) {
                          if (!window.speechSynthesis) break;
                          window.speechSynthesis.speak(buildUtterance(match[1]));
                          lastIdx = match.index + match[1].length;
                        }
                        buffer = buffer.slice(lastIdx);
                      }
                      // Apple: just accumulate — speak() will queue on [DONE]
                    }
                  } catch { /* ignore malformed SSE */ }
                }
                return pump();
              });

            return pump();
          })
          .catch(() => speak("حدث خطأ في الاتصال."));
      }
    },
    [speak, stopSpeaking, repeatLast, setLocation, buildUtterance]
  );

  // ─── recognition builder ─────────────────────────────────────────────────────
  const buildRecognition = useCallback(
    (SR: any, lang: string, onResult: (t: string) => void, onFail: () => void) => {
      const recognition = new SR();
      recognition.lang = lang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => { setIsListening(false); recognitionRef.current = null; };
      recognition.onerror = (e: any) => {
        setIsListening(false);
        recognitionRef.current = null;
        switch (e.error) {
          case "not-allowed":
          case "permission-denied":
            speak("لم يتم السماح باستخدام الميكروفون. يرجى السماح للمتصفح بالوصول إلى الميكروفون من إعدادات الجهاز ثم أعد المحاولة.");
            break;
          case "service-not-allowed":
            speak("خدمة التعرف على الصوت غير متاحة على هذا الجهاز. تأكد من الاتصال بالإنترنت وأن إعدادات الخصوصية تسمح بالتعرف على الصوت.");
            break;
          case "language-not-supported":
            onFail();
            break;
          case "network":
            speak("تعذّر الاتصال بخدمة التعرف على الصوت. تحقق من اتصالك بالإنترنت.");
            break;
          case "audio-capture":
            speak("لم يتم العثور على ميكروفون. تأكد من توصيل الميكروفون وإعطاء الإذن.");
            break;
          case "no-speech":
          case "aborted":
            break;
          default:
            speak("حدث خطأ في التعرف على الصوت. حاول مرة أخرى.");
        }
      };
      recognition.onresult = (e: any) => {
        const transcript = Array.from(e.results as any[])
          .flatMap((r: any) => Array.from(r as any[]))
          .map((alt: any) => alt.transcript)
          .join(" ")
          .trim();
        if (transcript) onResult(transcript);
      };

      return recognition;
    },
    [speak]
  );

  // ─── startListening ───────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    // *** THIS IS THE ONLY USER-GESTURE CONTEXT WE HAVE ON APPLE ***
    // 1. Speak any pending response RIGHT NOW (user gesture ✓)
    // 2. Cancel old speech, start fresh
    // 3. Launch STT

    if (IS_APPLE_SAFARI) {
      window.speechSynthesis?.cancel();

      if (pendingSpeechRef.current) {
        // Speak the pending AI response — user gesture guarantees iOS allows this
        speakNow(pendingSpeechRef.current, false); // already cancelled above
        pendingSpeechRef.current = "";
        setHasPendingSpeech(false);
        // Don't start listening this tap — let user hear the response first.
        // Next tap will start listening again.
        return;
      }

      // No pending speech — start listening.
      // Unlock speechSynthesis with a real audible word so future speakNow() calls work.
      // "جاري الاستماع" tells the user the mic is active AND unlocks iOS TTS.
      speakNow("جاري الاستماع", true);

      // iOS bug: speechSynthesis pauses after ~15 s — resume it periodically
      if (resumeTimerRef.current) clearInterval(resumeTimerRef.current);
      resumeTimerRef.current = setInterval(() => {
        if (window.speechSynthesis?.paused) window.speechSynthesis.resume();
      }, 10_000);
    } else {
      // Non-Apple: cancel and start immediately
      window.speechSynthesis?.cancel();
    }

    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      speak("متصفحك لا يدعم التعرف على الصوت. يرجى استخدام Chrome أو Safari.");
      return;
    }

    const launchRecognition = (lang: string) => {
      const tryFallback = () => {
        if (lang === "ar-SA") { speak("جارٍ المحاولة بلغة بديلة…"); launchRecognition("ar"); }
        else if (lang === "ar") { launchRecognition("en-US"); }
        else { speak("لا يدعم هذا الجهاز التعرف على الصوت باللغة العربية. حاول تثبيت اللغة العربية في إعدادات الجهاز."); }
      };

      const recognition = buildRecognition(SR, lang, handleVoiceCommand, tryFallback);
      recognitionRef.current = recognition;
      try { recognition.start(); }
      catch { setIsListening(false); recognitionRef.current = null; }
    };

    if (IS_APPLE_SAFARI && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then((stream) => { stream.getTracks().forEach((t) => t.stop()); launchRecognition("ar-SA"); })
        .catch((err: DOMException) => {
          if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
            speak("لم يتم السماح باستخدام الميكروفون. يرجى فتح إعدادات Safari وتفعيل الميكروفون لهذا الموقع.");
          } else {
            speak("تعذّر الوصول إلى الميكروفون على هذا الجهاز.");
          }
        });
    } else {
      launchRecognition("ar-SA");
    }
  }, [buildRecognition, handleVoiceCommand, speak, speakNow]);

  const stopListening = useCallback(() => {
    try { recognitionRef.current?.stop(); } catch {}
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  // ─── blind mode effect ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isBlindMode) {
      document.documentElement.classList.add("blind-mode");
    } else {
      document.documentElement.classList.remove("blind-mode");
      stopSpeaking();
      stopListening();
      setContractContext(null);
      pendingSpeechRef.current = "";
      setHasPendingSpeech(false);
      if (resumeTimerRef.current) { clearInterval(resumeTimerRef.current); resumeTimerRef.current = null; }
    }
    localStorage.setItem("blind-mode", String(isBlindMode));
  }, [isBlindMode, stopSpeaking, stopListening, setContractContext]);

  // ─── route-change announcements ───────────────────────────────────────────────
  useEffect(() => {
    if (!isBlindMode) return;
    const baseLocation = "/" + location.split("/").slice(1, 2).join("/");
    const name = PAGE_NAMES[baseLocation] || PAGE_NAMES[location] || "صفحة جديدة";
    const t = setTimeout(() => speak(name, false), 400);
    return () => clearTimeout(t);
  }, [location, isBlindMode, speak]);

  const toggleBlindMode = useCallback(() => {
    setIsBlindMode((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() =>
          speak("تم تفعيل وضع إمكانية الوصول. قل مساعدة لسماع الأوامر المتاحة. اضغط على مفتاح المسافة لتفعيل الاستماع."),
          200
        );
      } else {
        window.speechSynthesis?.cancel();
      }
      return next;
    });
  }, [speak]);

  // ─── keyboard shortcuts ───────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA";
      const key = e.key.toLowerCase();

      if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && key === "k") {
        e.preventDefault();
        toggleBlindMode();
        return;
      }
      if (!e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && key === "s" && isBlindMode && !inInput) {
        e.preventDefault();
        if (isListening) stopListening();
        else startListening();
        return;
      }
      if (e.key === "Escape" && isBlindMode) {
        stopSpeaking();
        stopListening();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isBlindMode, isListening, toggleBlindMode, startListening, stopListening, stopSpeaking]);

  return (
    <BlindModeContext.Provider
      value={{
        isBlindMode,
        toggleBlindMode,
        speak,
        stopSpeaking,
        repeatLast,
        isListening,
        toggleListening,
        lastCommand,
        isSpeechSupported,
        setContractContext,
        hasPendingSpeech,
      }}
    >
      {children}
    </BlindModeContext.Provider>
  );
}

export function useBlindMode() {
  return useContext(BlindModeContext);
}
