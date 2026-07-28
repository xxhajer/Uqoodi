import React, { useEffect } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

import { useGetDashboardStats, useGetRecentContracts } from "@workspace/api-client-react";
import { useBlindMode } from "@/contexts/BlindModeContext";

import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getContractStatus } from "@/lib/contractStatus";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: recentContracts, isLoading: contractsLoading } = useGetRecentContracts();
  const { isBlindMode, speak } = useBlindMode();

  // Auto-announce dashboard stats when blind mode is active
  useEffect(() => {
    if (!isBlindMode || statsLoading || !stats) return;
    const t = setTimeout(() => {
      speak(
        `لوحة المتابعة. إجمالي العقود: ${stats.totalContracts}. العقود المتوافقة: ${stats.compliantContracts}. عالية المخاطر: ${stats.highRiskContracts}. ` +
          (recentContracts && recentContracts.length > 0
            ? `آخر ${recentContracts.length} عقود معروضة في الجدول. قل "تحليل عقد" للبدء بتحليل جديد.`
            : "لا توجد عقود حتى الآن. قل تحليل عقد للبدء.")
      );
    }, 600);
    return () => clearTimeout(t);
  }, [isBlindMode, statsLoading, stats]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="max-w-[1200px] mx-auto p-4 md:p-8 space-y-6 md:space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">لوحة متابعة العقود</h1>
        <p className="text-muted-foreground mt-1 text-sm">نظرة عامة على تحليل العقود والامتثال</p>
      </div>

      {/* Stats Strip */}
      <section aria-label="إحصائيات العقود">
        <div className="bg-white border border-border shadow-sm rounded-lg flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-border">
          <StatItem
            title="إجمالي العقود"
            value={stats?.totalContracts}
            loading={statsLoading}
            aria-label={`إجمالي العقود: ${stats?.totalContracts ?? 0}`}
          />
          <StatItem
            title="العقود المتوافقة"
            value={stats?.compliantContracts}
            loading={statsLoading}
          />
          <StatItem
            title="تحتاج مراجعة"
            value={(stats?.totalContracts ?? 0) - ((stats?.compliantContracts ?? 0) + (stats?.highRiskContracts ?? 0))}
            loading={statsLoading}
          />
          <StatItem
            title="عالية المخاطر"
            value={stats?.highRiskContracts}
            loading={statsLoading}
            textClass="text-red-700"
          />
        </div>
      </section>

      {/* Recent Contracts Table */}
      <section className="space-y-4" aria-label="آخر العقود المحللة">
        <h2 className="text-lg font-bold text-foreground">آخر العقود</h2>

        <div className="bg-white rounded-lg border border-border shadow-sm overflow-hidden">
          {contractsLoading ? (
            <div className="p-6 space-y-4" role="status" aria-label="جاري تحميل العقود">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-6 w-1/4" />
                  <Skeleton className="h-6 w-1/6" />
                  <Skeleton className="h-6 w-1/6" />
                  <Skeleton className="h-6 w-1/6" />
                </div>
              ))}
            </div>
          ) : recentContracts && recentContracts.length > 0 ? (
            <Table aria-label="جدول آخر العقود">
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50 border-border">
                  <TableHead className="font-semibold text-foreground" scope="col">اسم العقد</TableHead>
                  <TableHead className="font-semibold text-foreground" scope="col">الحالة</TableHead>
                  <TableHead className="font-semibold text-foreground" scope="col">تاريخ التحديث</TableHead>
                  <TableHead className="font-semibold text-foreground" scope="col">مستوى المخاطر</TableHead>
                  <TableHead className="font-semibold text-foreground" scope="col">درجة الامتثال</TableHead>
                  <TableHead className="font-semibold text-foreground w-[100px]" scope="col">
                    <span className="sr-only">إجراءات</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentContracts.map((contract) => {
                  const status = getContractStatus(contract);
                  return (
                    <TableRow key={contract.id} className="border-border hover:bg-muted/30">
                      <TableCell className="font-medium text-foreground py-3">
                        {contract.contractTitle || contract.fileName || "عقد غير مسمى"}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold ${status.bg} ${status.text}`}
                          aria-label={`الحالة: ${status.label}`}
                        >
                          {status.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        <time dateTime={contract.analyzedAt}>
                          {format(new Date(contract.analyzedAt), "dd MMM yyyy", { locale: ar })}
                        </time>
                      </TableCell>
                      <TableCell>
                        {contract.highCount > 0 ? (
                          <span className="text-red-700 font-semibold text-sm" aria-label={`${contract.highCount} مخاطر عالية`}>
                            {contract.highCount} عالي
                          </span>
                        ) : contract.mediumCount > 0 ? (
                          <span className="text-amber-700 font-semibold text-sm" aria-label={`${contract.mediumCount} مخاطر متوسطة`}>
                            {contract.mediumCount} متوسط
                          </span>
                        ) : (
                          <span className="text-emerald-700 text-sm font-semibold">منخفض</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span
                            className="text-sm font-bold"
                            style={{
                              color:
                                contract.scoreColor === "green"
                                  ? "#059669"
                                  : contract.scoreColor === "red"
                                  ? "#b91c1c"
                                  : "#d97706",
                            }}
                            aria-label={`درجة الامتثال: ${contract.score} بالمائة`}
                          >
                            {contract.score}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-left">
                        <Link href={`/contracts/${contract.id}`}>
                          <span
                            className="text-sm font-medium text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                            aria-label={`عرض تفاصيل عقد ${contract.contractTitle || contract.fileName || "عقد غير مسمى"}`}
                          >
                            عرض
                          </span>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center text-muted-foreground" role="status">
              <p className="text-sm mb-4">لا توجد عقود حتى الآن.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatItem({
  title,
  value,
  loading,
  textClass = "text-foreground",
  "aria-label": ariaLabel,
}: {
  title: string;
  value?: number;
  loading: boolean;
  textClass?: string;
  "aria-label"?: string;
}) {
  return (
    <div className="flex-1 p-6 flex flex-col justify-center" role="group" aria-label={ariaLabel || `${title}: ${value ?? 0}`}>
      <p className="text-sm text-muted-foreground font-medium" aria-hidden="true">{title}</p>
      {loading ? (
        <Skeleton className="h-8 w-20 mt-2" aria-label="جاري التحميل" />
      ) : (
        <p className={`text-3xl font-bold mt-1.5 tracking-tight ${textClass}`} aria-hidden="true">
          {value ?? 0}
        </p>
      )}
    </div>
  );
}
