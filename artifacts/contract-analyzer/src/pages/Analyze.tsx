import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Loader2, UploadCloud, X } from "lucide-react";
import {
  useAnalyzeContract,
  getListContractsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetRecentContractsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useBlindMode } from "@/contexts/BlindModeContext";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const ANALYSIS_OPTIONS = [
  { id: "sama_compliance", label: "الامتثال لأنظمة ساما" },
  { id: "high_risk_clauses", label: "البنود عالية المخاطر" },
  { id: "data_protection", label: "حماية بيانات العملاء" },
  { id: "financing_terms", label: "شروط التمويل والفوائد" },
];

export default function Analyze() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isBlindMode, speak } = useBlindMode();

  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [options, setOptions] = useState<string[]>(ANALYSIS_OPTIONS.map((o) => o.id));
  const [step, setStep] = useState<1 | 2>(1);

  // Announce page instructions when blind mode is on
  useEffect(() => {
    if (!isBlindMode) return;
    const t = setTimeout(() => {
      speak(
        "صفحة تحليل عقد جديد. يمكنك لصق نص العقد في مربع النص، أو رفع ملف. جميع نطاقات المراجعة محددة تلقائياً. اضغط زر بدء المراجعة عند الانتهاء."
      );
    }, 600);
    return () => clearTimeout(t);
  }, [isBlindMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const { mutate: analyze } = useAnalyzeContract({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "اكتملت المراجعة بنجاح" });
        queryClient.invalidateQueries({ queryKey: getListContractsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetRecentContractsQueryKey() });
        if (isBlindMode) speak("اكتملت المراجعة بنجاح. جاري فتح النتائج.");
        setLocation(`/contracts/${data.id}`);
      },
      onError: (error) => {
        setStep(1);
        const msg = error.data?.error || error.message || "حدث خطأ غير متوقع";
        toast({ title: "فشل المراجعة", description: msg, variant: "destructive" });
        if (isBlindMode) speak(`فشل المراجعة: ${msg}`);
      },
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setText(content);
      if (isBlindMode) speak(`تم رفع الملف: ${file.name}. الآن اضغط بدء المراجعة.`);
    };
    reader.readAsText(file);
  };

  const toggleOption = (id: string) => {
    setOptions((prev) => (prev.includes(id) ? prev.filter((o) => o !== id) : [...prev, id]));
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFileName(null);
    setText("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (isBlindMode) speak("تم مسح الملف.");
  };

  const handleAnalyze = () => {
    if (!text.trim()) {
      toast({ title: "يرجى إدخال نص العقد", variant: "destructive" });
      if (isBlindMode) speak("يرجى إدخال نص العقد أو رفع ملف أولاً.");
      return;
    }
    if (options.length === 0) {
      toast({ title: "يرجى تحديد نطاق مراجعة واحد على الأقل", variant: "destructive" });
      if (isBlindMode) speak("يرجى تحديد نطاق مراجعة واحد على الأقل.");
      return;
    }
    setStep(2);
    if (isBlindMode) speak("جاري تحليل العقد. يرجى الانتظار، قد يستغرق هذا بضع ثوانٍ.");
    analyze({ data: { text, options, fileName } });
  };

  if (step === 2) {
    return (
      <div
        className="max-w-[1000px] mx-auto p-8 flex flex-col items-center justify-center min-h-[60vh] space-y-6"
        role="status"
        aria-live="polite"
        aria-label="جاري معالجة العقد"
      >
        <div className="flex items-center gap-4 text-sm font-semibold mb-8" aria-hidden="true">
          <span className="text-muted-foreground">① رفع الملف</span>
          <span className="text-border">——</span>
          <span className="text-primary border-b-2 border-primary pb-1">② معالجة العقد</span>
          <span className="text-border">——</span>
          <span className="text-muted-foreground">③ نتائج المراجعة</span>
        </div>

        <Loader2 className="h-12 w-12 animate-spin text-primary" aria-hidden="true" />
        <h2 className="text-xl font-bold text-foreground">جاري المراجعة...</h2>
        <p className="text-muted-foreground text-sm">يقوم النظام الآن بمطابقة البنود مع متطلبات الامتثال</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1000px] mx-auto p-8 space-y-8">
      {/* Progress indicator */}
      <div
        className="flex items-center justify-center gap-4 text-sm font-semibold mb-2"
        aria-label="الخطوة الأولى من ثلاث: رفع الملف"
        role="progressbar"
        aria-valuenow={1}
        aria-valuemin={1}
        aria-valuemax={3}
      >
        <span className="text-primary border-b-2 border-primary pb-1">① رفع الملف</span>
        <span className="text-border" aria-hidden="true">——</span>
        <span className="text-muted-foreground">② معالجة العقد</span>
        <span className="text-border" aria-hidden="true">——</span>
        <span className="text-muted-foreground">③ نتائج المراجعة</span>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-foreground">تحليل عقد جديد</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white rounded-lg border border-border shadow-sm p-6">
            <h2 className="font-semibold text-foreground mb-4">إدخال نص العقد</h2>

            {/* File upload zone */}
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:bg-muted/20 transition-colors mb-4 focus-within:ring-2 focus-within:ring-primary"
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label={fileName ? `ملف محدد: ${fileName}. اضغط لتغيير الملف` : "منطقة رفع الملف. اضغط لاختيار ملف"}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".txt,.pdf,.doc,.docx"
                onChange={handleFileUpload}
                aria-label="اختر ملف عقد"
              />
              <UploadCloud className="h-8 w-8 text-muted-foreground mx-auto mb-3" aria-hidden="true" />
              {fileName ? (
                <div className="flex items-center justify-center gap-2">
                  <span className="font-medium text-primary text-sm">{fileName}</span>
                  <button
                    onClick={clearFile}
                    className="text-muted-foreground hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive rounded"
                    aria-label={`إزالة الملف ${fileName}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p className="text-sm font-medium text-foreground">اختر ملف أو اسحبه هنا</p>
              )}
            </div>

            <div className="flex items-center gap-2 mb-4" aria-hidden="true">
              <div className="h-px bg-border flex-1" />
              <span className="text-xs text-muted-foreground">أو الصق النص</span>
              <div className="h-px bg-border flex-1" />
            </div>

            <Textarea
              placeholder="قم بلصق محتوى العقد هنا..."
              className="min-h-[250px] bg-muted/10 border-border text-sm leading-relaxed"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="نص العقد — الصق محتوى العقد هنا"
              aria-required="true"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-border shadow-sm p-6">
            <h2 className="font-semibold text-foreground mb-4">نطاق المراجعة</h2>
            <fieldset>
              <legend className="sr-only">اختر نطاقات المراجعة</legend>
              <div className="space-y-4">
                {ANALYSIS_OPTIONS.map((option) => (
                  <Label key={option.id} className="flex items-center gap-3 cursor-pointer">
                    <Checkbox
                      id={option.id}
                      checked={options.includes(option.id)}
                      onCheckedChange={() => toggleOption(option.id)}
                      className="border-primary/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      aria-label={option.label}
                    />
                    <span className="text-sm font-medium leading-none">
                      {option.label}
                    </span>
                  </Label>
                ))}
              </div>
            </fieldset>
          </div>

          <Button
            className="w-full h-11 bg-primary hover:bg-primary/90 text-white font-semibold text-base shadow-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            onClick={handleAnalyze}
            aria-label="بدء تحليل العقد"
          >
            بدء المراجعة
          </Button>
        </div>
      </div>
    </div>
  );
}
