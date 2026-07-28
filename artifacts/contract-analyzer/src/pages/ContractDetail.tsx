import React, { useEffect } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Printer, Download, ChevronRight } from "lucide-react";

import { useGetContract } from "@workspace/api-client-react";
import { useBlindMode } from "@/contexts/BlindModeContext";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getContractStatus } from "@/lib/contractStatus";

export default function ContractDetail({ id }: { id: string }) {
  const contractId = parseInt(id, 10);
  const { data: contract, isLoading, isError } = useGetContract(contractId);
  const { isBlindMode, speak, setContractContext } = useBlindMode();

  const highIssues = contract?.issues.filter((i: any) => i.level === "high") ?? [];
  const mediumIssues = contract?.issues.filter((i: any) => i.level === "medium") ?? [];
  const lowIssues = contract?.issues.filter((i: any) => i.level === "low") ?? [];

  // Register contract data for voice assistant + auto-announce results
  useEffect(() => {
    if (!contract) return;

    const ctx = {
      title: contract.contractTitle || contract.fileName || "عقد",
      score: contract.score,
      scoreLabel: contract.scoreLabel,
      highCount: contract.highCount,
      mediumCount: contract.mediumCount,
      lowCount: contract.lowCount,
      highIssues: highIssues.map((i: any) => ({ title: i.title, samaRef: i.samaRef })),
      recommendations: highIssues.map(
        (i: any) => `تعديل البند المتعلق بـ ${i.title}`
      ),
    };

    setContractContext(ctx);

    // Auto-announce when blind mode is active
    if (isBlindMode) {
      const announcement = [
        `تم تحميل نتائج تحليل العقد: ${ctx.title}.`,
        `درجة الامتثال: ${ctx.score} بالمائة — ${ctx.scoreLabel}.`,
        `المخاطر: ${ctx.highCount} عالية، ${ctx.mediumCount} متوسطة، ${ctx.lowCount} منخفضة.`,
        ctx.highCount > 0
          ? `البنود عالية المخاطر تتطلب تعديل فوري: ${highIssues
              .slice(0, 3)
              .map((i: any) => i.title)
              .join("، ")}.`
          : "لا توجد مخاطر عالية.",
        `قل "اقرأ التقرير" للاستماع إلى التفاصيل الكاملة، أو "اشرح المخاطر" لمزيد من التفاصيل.`,
      ].join(" ");

      const t = setTimeout(() => speak(announcement), 600);
      return () => clearTimeout(t);
    }

    return () => setContractContext(null);
  }, [contract, isBlindMode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clean up context on unmount
  useEffect(() => {
    return () => setContractContext(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center" role="status" aria-live="polite">
        <p className="text-muted-foreground text-sm font-medium">جاري تحميل التفاصيل...</p>
      </div>
    );
  }

  if (isError || !contract) {
    return (
      <div className="p-8 text-center text-muted-foreground" role="alert">
        <p>تعذر تحميل العقد.</p>
        <Link href="/contracts">
          <Button variant="outline" className="mt-4">
            العودة لسجل العقود
          </Button>
        </Link>
      </div>
    );
  }

  const status = getContractStatus(contract);
  const printDocument = () => window.print();

  return (
    <div className="max-w-[1200px] mx-auto p-8 space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="مسار التنقل" className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
        <Link href="/contracts" className="hover:text-foreground hover:underline">
          سجل العقود
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="text-foreground font-medium" aria-current="page">
          {contract.contractTitle || contract.fileName || "عقد"}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">
              {contract.contractTitle || contract.fileName || "عقد غير مسمى"}
            </h1>
            <span
              className={`px-2 py-0.5 rounded text-xs font-semibold ${status.bg} ${status.text}`}
              aria-label={`الحالة: ${status.label}`}
            >
              {status.label}
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            آخر تحديث:{" "}
            <time dateTime={contract.analyzedAt}>
              {format(new Date(contract.analyzedAt), "dd MMM yyyy", { locale: ar })}
            </time>
          </p>
        </div>
        <div className="flex gap-2 shrink-0 print:hidden">
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 shadow-none border-border"
            onClick={printDocument}
            aria-label="طباعة العقد"
          >
            <Printer className="h-4 w-4" aria-hidden="true" /> طباعة
          </Button>
          <Button
            size="sm"
            className="h-9 gap-2 shadow-none text-white bg-primary hover:bg-primary/90"
            aria-label="تصدير العقد كملف PDF"
          >
            <Download className="h-4 w-4" aria-hidden="true" /> تصدير PDF
          </Button>
        </div>
      </div>

      {/* Compliance score summary for screen readers */}
      <div className="sr-only" aria-live="polite" role="status">
        درجة الامتثال: {contract.score} بالمائة. مخاطر عالية: {contract.highCount}. مخاطر متوسطة: {contract.mediumCount}.
      </div>

      <Tabs defaultValue="info" className="w-full">
        <TabsList
          className="w-full justify-start bg-transparent border-b border-border rounded-none h-auto p-0 space-x-0 space-x-reverse mb-6"
          aria-label="أقسام تفاصيل العقد"
        >
          <TabsTrigger
            value="info"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-medium"
            aria-label="معلومات العقد"
          >
            معلومات العقد
          </TabsTrigger>
          <TabsTrigger
            value="issues"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-medium"
            aria-label={`بنود العقد — ${contract.issues.length} بنود`}
          >
            بنود العقد ({contract.issues.length})
          </TabsTrigger>
          <TabsTrigger
            value="risk"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-medium"
            aria-label="تحليل المخاطر"
          >
            تحليل المخاطر
          </TabsTrigger>
          <TabsTrigger
            value="report"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-medium"
            aria-label="تقرير المراجعة الكاملة"
          >
            تقرير المراجعة
          </TabsTrigger>
        </TabsList>

        {/* Contract Info */}
        <TabsContent value="info" className="space-y-6 outline-none">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className="bg-white rounded-lg border border-border shadow-sm p-6"
              aria-label={`درجة الامتثال: ${contract.score} بالمائة`}
            >
              <h2 className="text-sm font-semibold text-muted-foreground mb-4">درجة الامتثال</h2>
              <div className="flex items-center gap-4">
                <div
                  className="text-5xl font-bold"
                  style={{
                    color:
                      contract.scoreColor === "green"
                        ? "#059669"
                        : contract.scoreColor === "red"
                        ? "#b91c1c"
                        : "#d97706",
                  }}
                  aria-hidden="true"
                >
                  {contract.score}%
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">{contract.scoreLabel}</span>
                  <span className="text-xs text-muted-foreground mt-1">مطابقة مع لوائح ساما</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-border shadow-sm p-6 space-y-4">
              <h2 className="text-sm font-semibold text-muted-foreground mb-2">التفاصيل الأساسية</h2>
              <dl className="grid grid-cols-2 gap-y-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">اسم الملف</dt>
                  <dd className="font-medium text-foreground mt-0.5 truncate">{contract.fileName || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">تاريخ الانتهاء</dt>
                  <dd className="font-medium text-foreground mt-0.5">{contract.expirationDate || "غير محدد"}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">نطاق المراجعة</dt>
                  <dd className="flex flex-wrap gap-2 mt-1.5">
                    {contract.analysisOptions.map((opt: string) => (
                      <span
                        key={opt}
                        className="px-2 py-1 bg-muted rounded text-xs font-medium border border-border"
                      >
                        {opt.replace(/_/g, " ")}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </TabsContent>

        {/* Issues */}
        <TabsContent value="issues" className="outline-none space-y-4">
          <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
            {contract.issues.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground" role="status">
                لا توجد ملاحظات أو بنود تتطلب المراجعة.
              </div>
            ) : (
              <Table aria-label="جدول بنود العقد والملاحظات">
                <TableHeader>
                  <TableRow className="bg-muted/30 border-border">
                    <TableHead className="w-[120px] font-semibold" scope="col">المستوى</TableHead>
                    <TableHead className="font-semibold" scope="col">البند / الملاحظة</TableHead>
                    <TableHead className="font-semibold w-[180px]" scope="col">مرجع ساما</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...highIssues, ...mediumIssues, ...lowIssues].map((issue, idx) => (
                    <TableRow key={idx} className="border-border">
                      <TableCell>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            issue.level === "high"
                              ? "bg-red-50 text-red-700"
                              : issue.level === "medium"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                          aria-label={`مستوى الخطر: ${issue.level === "high" ? "عالي" : issue.level === "medium" ? "متوسط" : "منخفض"}`}
                        >
                          {issue.level === "high" ? "عالي" : issue.level === "medium" ? "متوسط" : "منخفض"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground text-sm">{issue.title}</p>
                        <p className="text-muted-foreground text-sm mt-1 leading-relaxed">{issue.description}</p>
                      </TableCell>
                      <TableCell className="text-sm text-foreground font-mono" aria-label={`مرجع ساما: ${issue.samaRef || "غير محدد"}`}>
                        {issue.samaRef || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* Risk Analysis */}
        <TabsContent value="risk" className="outline-none">
          <div
            className="bg-white rounded-lg border border-border shadow-sm p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-border"
            role="region"
            aria-label="ملخص تحليل المخاطر"
          >
            <div className="py-4 md:py-0">
              <p className="text-sm font-semibold text-muted-foreground">مخاطر عالية</p>
              <p
                className="text-4xl font-bold text-red-700 mt-2"
                aria-label={`${contract.highCount} مخاطر عالية`}
              >
                {contract.highCount}
              </p>
              <p className="text-xs text-muted-foreground mt-2">تتطلب تعديل فوري</p>
            </div>
            <div className="py-4 md:py-0">
              <p className="text-sm font-semibold text-muted-foreground">مخاطر متوسطة</p>
              <p
                className="text-4xl font-bold text-amber-700 mt-2"
                aria-label={`${contract.mediumCount} مخاطر متوسطة`}
              >
                {contract.mediumCount}
              </p>
              <p className="text-xs text-muted-foreground mt-2">تحتاج مراجعة</p>
            </div>
            <div className="py-4 md:py-0">
              <p className="text-sm font-semibold text-muted-foreground">مخاطر منخفضة</p>
              <p
                className="text-4xl font-bold text-emerald-700 mt-2"
                aria-label={`${contract.lowCount} مخاطر منخفضة`}
              >
                {contract.lowCount}
              </p>
              <p className="text-xs text-muted-foreground mt-2">ملاحظات عامة</p>
            </div>
          </div>
        </TabsContent>

        {/* Report */}
        <TabsContent value="report" className="outline-none">
          <div
            className="bg-white rounded-lg border border-border shadow-sm p-8 max-w-3xl mx-auto print:border-none print:shadow-none print:p-0"
            role="article"
            aria-label="تقرير المراجعة الامتثالية"
          >
            <div className="text-center mb-8 border-b border-border pb-6">
              <h2 className="text-xl font-bold">تقرير المراجعة الامتثالية</h2>
              <p className="text-muted-foreground mt-2 text-sm">{contract.contractTitle}</p>
            </div>

            <div className="space-y-6">
              <section aria-labelledby="review-summary">
                <h3 id="review-summary" className="font-semibold border-b border-border pb-2 mb-3">
                  ملخص المراجعة
                </h3>
                <p className="text-sm leading-relaxed text-foreground">
                  تمت مراجعة العقد المشار إليه أعلاه وتبين أن نسبة الامتثال لمتطلبات البنك المركزي
                  السعودي (ساما) تبلغ{" "}
                  <strong>{contract.score}%</strong>. يتضمن العقد{" "}
                  <strong>{contract.highCount}</strong> ملاحظات عالية المخاطر يجب معالجتها.
                </p>
              </section>

              <section aria-labelledby="recommendations">
                <h3 id="recommendations" className="font-semibold border-b border-border pb-2 mb-3">
                  التوصيات
                </h3>
                <ul
                  className="list-disc list-inside text-sm space-y-2 text-foreground pr-4"
                  aria-label="قائمة التوصيات"
                >
                  {highIssues.map((issue: any, idx: number) => (
                    <li key={idx}>
                      تعديل البند المتعلق بـ: {issue.title} (مرجع ساما: {issue.samaRef})
                    </li>
                  ))}
                  {highIssues.length === 0 && (
                    <li>لا توجد توصيات جوهرية للتعديل. العقد متوافق بشكل عام.</li>
                  )}
                </ul>
              </section>

              <div className="pt-12 flex justify-between text-sm text-muted-foreground font-medium border-t border-border mt-12">
                <div>توقيع المراجع: ___________________</div>
                <div>التاريخ: {format(new Date(), "dd / MM / yyyy")}</div>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
