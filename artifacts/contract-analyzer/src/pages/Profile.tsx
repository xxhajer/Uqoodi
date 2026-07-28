import React from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { User as UserIcon, Mail, Building, Clock, ShieldCheck, Fingerprint, Settings } from "lucide-react";

import { useGetMe } from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Profile() {
  const { data: user, isLoading } = useGetMe();

  if (isLoading || !user) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <div className="md:col-span-2 space-y-4">
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  const initials = user.username ? user.username.substring(0, 2).toUpperCase() : "م";
  const roleLabel = user.role === "admin" ? "مدير النظام" : "محلل عقود";

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">الملف الشخصي</h2>
        <p className="text-muted-foreground mt-0.5 text-sm">معلومات الحساب والصلاحيات الوظيفية</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Avatar card */}
        <div className="bg-white rounded-xl border border-border shadow-sm p-6 flex flex-col items-center text-center">
          <div
            className="h-24 w-24 rounded-2xl flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-md"
            style={{ background: "hsl(225 44% 18%)" }}
          >
            {initials}
          </div>
          <h3 className="text-xl font-bold text-foreground">{user.username}</h3>
          <p className="text-muted-foreground text-sm mt-1">{user.department || "القطاع المالي"}</p>
          <span
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold"
            style={{ background: "hsl(225 44% 18% / 0.07)", color: "hsl(225 44% 22%)" }}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {roleLabel}
          </span>

          <div className="w-full mt-6 pt-5 border-t border-border space-y-2.5 text-sm text-muted-foreground text-right">
            <div className="flex items-center gap-2">
              <Fingerprint className="h-3.5 w-3.5 shrink-0" />
              <span>EMP-{String(user.id).padStart(5, "0")}</span>
            </div>
            {user.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate" dir="ltr" style={{ textAlign: "right" }}>{user.email}</span>
              </div>
            )}
          </div>
        </div>

        {/* Info card */}
        <div className="md:col-span-2 bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div>
              <h3 className="font-bold text-foreground">معلومات الحساب</h3>
              <p className="text-xs text-muted-foreground mt-0.5">بيانات الموظف المسجلة في النظام</p>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs">
              <Settings className="h-3.5 w-3.5" />
              تعديل
            </Button>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InfoField icon={UserIcon} label="اسم المستخدم" value={user.username} />
            <InfoField icon={Mail} label="البريد الإلكتروني" value={user.email || "غير محدد"} dir="ltr" />
            <InfoField icon={Building} label="القسم / الإدارة" value={user.department || "غير محدد"} />
            <InfoField icon={Fingerprint} label="المعرف الوظيفي" value={`EMP-${String(user.id).padStart(5, "0")}`} mono />
          </div>

          <div
            className="mx-6 mb-6 rounded-xl flex items-center gap-4 p-4"
            style={{ background: "hsl(225 44% 18% / 0.05)", border: "1px solid hsl(225 44% 18% / 0.1)" }}
          >
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "hsl(225 44% 18% / 0.1)" }}
            >
              <Clock className="h-5 w-5" style={{ color: "hsl(225 44% 30%)" }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">تاريخ الانضمام</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                تم إنشاء هذا الحساب في{" "}
                {format(new Date(user.createdAt), "dd MMMM yyyy", { locale: ar })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoField({ icon: Icon, label, value, dir, mono }: any) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wide">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </label>
      <div
        className="h-10 flex items-center px-3 rounded-lg border border-border text-sm font-medium text-foreground"
        style={{ background: "hsl(40 20% 96%)" }}
        dir={dir}
      >
        <span className={mono ? "font-mono" : ""}>{value}</span>
      </div>
    </div>
  );
}
