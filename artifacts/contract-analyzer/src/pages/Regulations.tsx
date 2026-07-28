import React, { useState } from "react";
import {
  BookOpen,
  Scale,
  ShieldCheck,
  Briefcase,
  Landmark,
  Users,
  Search,
  ExternalLink,
} from "lucide-react";

import { Input } from "@/components/ui/input";

const REGULATIONS = [
  {
    title: "مبادئ حماية عملاء المصارف",
    description: "تحدد المبادئ الأساسية التي يجب على البنوك الالتزام بها لضمان حماية حقوق العملاء في كافة تعاملاتهم المصرفية.",
    icon: Users,
    updatedAt: "2022-09-15",
    ref: "SAMA-CP-01",
    color: "blue",
  },
  {
    title: "ضوابط التمويل الاستهلاكي",
    description: "الضوابط المنظمة لمنح القروض الشخصية، بما في ذلك حساب معدل النسبة السنوي (APR) والرسوم الإدارية وغرامات التأخير.",
    icon: Landmark,
    updatedAt: "2023-01-10",
    ref: "SAMA-CF-04",
    color: "navy",
  },
  {
    title: "لائحة التمويل العقاري للأفراد",
    description: "الأحكام المتعلقة بعقود التمويل العقاري، التأمين على العقار، الجدولة، وحقوق العميل عند السداد المبكر.",
    icon: Briefcase,
    updatedAt: "2021-11-20",
    ref: "SAMA-RE-02",
    color: "amber",
  },
  {
    title: "حماية البيانات والمعلومات",
    description: "متطلبات الحفاظ على سرية معلومات العملاء وضوابط مشاركتها مع أطراف ثالثة وفقاً لنظام حماية البيانات الشخصية.",
    icon: ShieldCheck,
    updatedAt: "2023-05-05",
    ref: "SAMA-DP-08",
    color: "green",
  },
  {
    title: "قواعد السلوكيات وأخلاقيات العمل",
    description: "المعايير الملزمة للمؤسسات المالية فيما يخص الشفافية والإفصاح والتعامل العادل مع جميع فئات العملاء.",
    icon: Scale,
    updatedAt: "2020-04-12",
    ref: "SAMA-ETH-01",
    color: "purple",
  },
  {
    title: "ضوابط الرسوم والعمولات",
    description: "جدول الحد الأقصى للرسوم والعمولات التي يحق للبنوك تقاضيها مقابل الخدمات والمنتجات المصرفية.",
    icon: BookOpen,
    updatedAt: "2023-08-01",
    ref: "SAMA-FEE-05",
    color: "navy",
  },
];

const colorMap: Record<string, { iconBg: string; iconColor: string; refBg: string; refText: string }> = {
  navy: { iconBg: "hsl(225 44% 18% / 0.08)", iconColor: "hsl(225 44% 28%)", refBg: "hsl(225 44% 18% / 0.06)", refText: "hsl(225 44% 25%)" },
  blue: { iconBg: "hsl(213 94% 68% / 0.12)", iconColor: "hsl(213 80% 40%)", refBg: "hsl(213 94% 68% / 0.08)", refText: "hsl(213 80% 35%)" },
  amber: { iconBg: "hsl(43 96% 56% / 0.12)", iconColor: "hsl(43 80% 36%)", refBg: "hsl(43 96% 56% / 0.08)", refText: "hsl(43 80% 32%)" },
  green: { iconBg: "hsl(142 71% 38% / 0.10)", iconColor: "hsl(142 60% 30%)", refBg: "hsl(142 71% 38% / 0.07)", refText: "hsl(142 60% 26%)" },
  purple: { iconBg: "hsl(262 83% 58% / 0.10)", iconColor: "hsl(262 60% 42%)", refBg: "hsl(262 83% 58% / 0.07)", refText: "hsl(262 60% 38%)" },
};

export default function Regulations() {
  const [search, setSearch] = useState("");

  const filtered = REGULATIONS.filter(
    (r) =>
      r.title.includes(search) ||
      r.description.includes(search) ||
      r.ref.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-5">
        <div>
          <h2 className="text-2xl font-bold text-foreground">اللوائح التنظيمية — ساما</h2>
          <p className="text-muted-foreground mt-1 text-sm max-w-xl">
            مكتبة مرجعية لأبرز لوائح وتعليمات البنك المركزي السعودي التي يعتمدها نظام التحليل الذكي.
          </p>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="البحث في اللوائح..."
            className="pr-10 h-9 bg-white border-border text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-regulations"
          />
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground">
          <Search className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium text-foreground">لا توجد نتائج</p>
          <p className="text-sm mt-1">جرب كلمة بحث مختلفة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((reg, index) => {
            const Icon = reg.icon;
            const c = colorMap[reg.color] ?? colorMap.navy;
            return (
              <div
                key={index}
                className="bg-white rounded-xl border border-border shadow-sm p-5 flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group"
                data-testid={`card-regulation-${index}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="h-11 w-11 rounded-xl flex items-center justify-center" style={{ background: c.iconBg }}>
                    <Icon className="h-5 w-5" style={{ color: c.iconColor }} />
                  </div>
                  <span
                    className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg"
                    style={{ background: c.refBg, color: c.refText }}
                  >
                    {reg.ref}
                  </span>
                </div>

                <h3 className="font-bold text-foreground leading-snug mb-2">{reg.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{reg.description}</p>

                <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    آخر تحديث: <span dir="ltr" className="inline-block">{reg.updatedAt}</span>
                  </span>
                  <button
                    className="inline-flex items-center gap-1 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: c.iconColor }}
                  >
                    التفاصيل <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer info */}
      <div
        className="rounded-xl flex items-start gap-4 p-5"
        style={{ background: "hsl(225 44% 18% / 0.04)", border: "1px solid hsl(225 44% 18% / 0.1)" }}
      >
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "hsl(225 44% 18% / 0.08)" }}
        >
          <ShieldCheck className="h-5 w-5" style={{ color: "hsl(225 44% 28%)" }} />
        </div>
        <div>
          <h4 className="font-bold text-foreground text-sm mb-1">المطابقة الآلية</h4>
          <p className="text-sm text-muted-foreground leading-relaxed">
            يقوم نظام "محلل العقود الذكي" بتحديث قاعدة معرفته تلقائياً بأحدث التعاميم الصادرة من البنك المركزي السعودي لضمان دقة التحليل وتوافقه الدائم مع الأنظمة السارية.
          </p>
        </div>
      </div>
    </div>
  );
}
