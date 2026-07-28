import React, { useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, ChevronDown, ChevronUp, X } from "lucide-react";
import { useBlindMode } from "@/contexts/BlindModeContext";

const COMMANDS = [
  { ar: "الرئيسية", en: "dashboard", desc: "فتح لوحة التحكم" },
  { ar: "تحليل عقد", en: "analyze contract", desc: "فتح صفحة التحليل" },
  { ar: "سجل العقود", en: "contracts", desc: "عرض العقود" },
  { ar: "اقرأ التقرير", en: "read report", desc: "قراءة نتائج العقد" },
  { ar: "اشرح المخاطر", en: "explain risk", desc: "شرح تفاصيل المخاطر" },
  { ar: "درجة الامتثال", en: "compliance score", desc: "سماع درجة الامتثال" },
  { ar: "كرر", en: "repeat", desc: "تكرار آخر جملة" },
  { ar: "وقف", en: "stop", desc: "إيقاف الكلام" },
  { ar: "ارجع", en: "go back", desc: "العودة للسابق" },
  { ar: "مساعدة", en: "help", desc: "سماع كل الأوامر" },
];

export default function BlindModePanel() {
  const { isBlindMode, isListening, toggleListening, lastCommand, speak, stopSpeaking, isSpeechSupported, hasPendingSpeech } =
    useBlindMode();
  const [expanded, setExpanded] = useState(false);
  const [muted, setMuted] = useState(false);

  if (!isBlindMode) return null;

  const handleMic = () => {
    toggleListening();
  };

  const handleMute = () => {
    if (!muted) {
      stopSpeaking();
    }
    setMuted((m) => !m);
  };

  const handleSpeak = (text: string) => {
    if (!muted) speak(text);
  };

  return (
    <div
      role="complementary"
      aria-label="لوحة إمكانية الوصول الصوتي"
      className="fixed bottom-5 left-5 z-50 flex flex-col items-start gap-2"
      style={{ direction: "rtl" }}
    >
      {/* Expanded commands panel */}
      {expanded && (
        <div
          className="rounded-xl shadow-2xl border p-4 w-72 text-sm"
          style={{
            background: "hsl(215 25% 14%)",
            borderColor: "hsl(43 72% 45%)",
            color: "#fff",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="font-bold text-sm" style={{ color: "hsl(43 72% 65%)" }}>
              الأوامر الصوتية
            </span>
            <button
              onClick={() => setExpanded(false)}
              className="text-white/50 hover:text-white transition-colors rounded p-0.5"
              aria-label="إغلاق قائمة الأوامر"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="space-y-1.5" role="list" aria-label="قائمة الأوامر المتاحة">
            {COMMANDS.map((cmd) => (
              <li
                key={cmd.ar}
                className="flex items-center justify-between gap-2 py-1 border-b border-white/10 last:border-0"
              >
                <div className="flex flex-col">
                  <span className="font-semibold text-white text-xs">{cmd.ar}</span>
                  <span className="text-white/40 text-xs">{cmd.en}</span>
                </div>
                <span className="text-white/60 text-xs text-left">{cmd.desc}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-white/40 text-xs">
            اضغط <kbd className="bg-white/10 px-1 rounded">Space</kbd> للاستماع ·{" "}
            <kbd className="bg-white/10 px-1 rounded">Esc</kbd> للإيقاف
          </p>
        </div>
      )}

      {/* Main floating bar */}
      <div
        className="flex items-center gap-2 rounded-2xl shadow-2xl px-3 py-2.5"
        style={{
          background: "hsl(215 25% 14%)",
          border: `2px solid ${isListening ? "#ef4444" : "hsl(43 72% 45%)"}`,
          minWidth: 220,
          transition: "border-color 0.2s",
        }}
      >
        {/* Mic button */}
        <button
          onClick={handleMic}
          aria-label={
            hasPendingSpeech
              ? "اضغط للاستماع للرد"
              : isListening
              ? "إيقاف الاستماع"
              : "تفعيل الاستماع الصوتي"
          }
          aria-pressed={isListening}
          className="relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
          style={{
            width: 44,
            height: 44,
            background: hasPendingSpeech
              ? "#f59e0b"
              : isListening
              ? "#ef4444"
              : "hsl(43 72% 45%)",
            flexShrink: 0,
            transition: "background 0.2s",
          }}
        >
          {isListening ? (
            <>
              <span
                className="absolute inset-0 rounded-full animate-ping opacity-30"
                style={{ background: "#ef4444" }}
              />
              <MicOff className="h-5 w-5 text-white relative z-10" />
            </>
          ) : hasPendingSpeech ? (
            <>
              {/* Amber pulse = pending Apple response */}
              <span
                className="absolute inset-0 rounded-full animate-ping opacity-40"
                style={{ background: "#f59e0b" }}
              />
              <Volume2 className="h-5 w-5 text-white relative z-10" />
            </>
          ) : (
            <Mic className="h-5 w-5 text-white" />
          )}
        </button>

        {/* Status + last command */}
        <div className="flex flex-col flex-1 min-w-0">
          <span
            className="text-xs font-bold"
            style={{
              color: hasPendingSpeech
                ? "#fcd34d"
                : isListening
                ? "#fca5a5"
                : "hsl(43 72% 65%)",
            }}
            aria-live="polite"
          >
            {hasPendingSpeech
              ? "اضغط للاستماع للرد ▶"
              : isListening
              ? "جاري الاستماع..."
              : "وضع إمكانية الوصول"}
          </span>
          {lastCommand ? (
            <span
              className="text-xs truncate"
              style={{ color: "rgba(255,255,255,0.55)" }}
              aria-label={`آخر أمر: ${lastCommand}`}
            >
              "{lastCommand}"
            </span>
          ) : (
            <span className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
              قل أمراً أو اضغط Space
            </span>
          )}
        </div>

        {/* Mute toggle */}
        <button
          onClick={handleMute}
          aria-label={muted ? "تفعيل الصوت" : "كتم الصوت"}
          aria-pressed={muted}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
          style={{ color: muted ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.7)" }}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        {/* Expand/collapse commands */}
        <button
          onClick={() => {
            setExpanded((e) => !e);
            if (!expanded) handleSpeak("قائمة الأوامر المتاحة");
          }}
          aria-label={expanded ? "إخفاء قائمة الأوامر" : "عرض قائمة الأوامر"}
          aria-expanded={expanded}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
          style={{ color: "rgba(255,255,255,0.7)" }}
        >
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>
      </div>

      {/* ARIA live region for screen readers */}
      <div aria-live="assertive" aria-atomic="true" className="sr-only" id="blind-mode-live" />
    </div>
  );
}
