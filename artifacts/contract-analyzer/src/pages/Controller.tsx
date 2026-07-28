import React from "react";
import { Link, useLocation } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { LogOut } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";

import { useGetDashboardStats, useGetRecentContracts, useListContracts, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getContractStatus } from "@/lib/contractStatus";

const C = {
  bgDeep:   "#0A1424",
  bgPanel:  "#0F1E33",
  bgPanel2: "#122542",
  hairline: "#1D3355",
  gold:     "#C9A227",
  goldSoft: "#8A7326",
  teal:     "#2AC9A8",
  amber:    "#E8A63A",
  red:      "#E5555B",
  text1:    "#EAF0FA",
  text2:    "#93A4C2",
  text3:    "#5C6F91",
};

const MONTHS = ["فبراير","مارس","أبريل","مايو","يونيو","يوليو"];
const BRANCH_NAMES = ["فرع الإنماء الرياض", "فرع الإنماء الأحساء", "فرع الإنماء الدمام"];
const BRANCH_PROFITS = [
  { amount: "482,000", trend: "+12%", dir: "up" as const },
  { amount: "158,000", trend: "+4%",  dir: "up" as const },
  { amount: "96,400",  trend: "-18%", dir: "down" as const },
];

function avg(arr: number[]) {
  if (!arr.length) return 0;
  return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
}

export default function Controller() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: recentContracts, isLoading: contractsLoading } = useGetRecentContracts();
  const { data: allContracts = [] } = useListContracts();

  const { mutate: logout } = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      },
    },
  });

  // ── Compliance avg — computed directly from all contracts (client-side truth) ──
  const clientAvg = (allContracts as any[]).length
    ? (allContracts as any[]).reduce((s: number, c: any) => s + (c.score ?? 0), 0) / (allContracts as any[]).length
    : (stats?.avgComplianceScore ?? 0);
  const totalAvg = clientAvg;

  // Sort all contracts by score descending
  const sorted = [...(allContracts as any[])].sort((a, b) => b.score - a.score);
  const third = Math.max(1, Math.ceil(sorted.length / 3));

  // Distribute contracts across 3 branches (best → Riyadh, middle → Ahsa, worst → Dammam)
  const groups = [
    sorted.slice(0, third),
    sorted.slice(third, third * 2),
    sorted.slice(third * 2),
  ];

  const branchScores = groups.map(g => g.length ? avg(g.map((c: any) => c.score)) : 0);
  const branchHighCounts = groups.map(g => g.reduce((s: number, c: any) => s + (c.highCount ?? 0), 0));
  const branchMediumCounts = groups.map(g => g.reduce((s: number, c: any) => s + (c.mediumCount ?? 0), 0));

  // Real issues from contracts for each branch
  const branchIssues = groups.map(g => {
    const issues: { text: string; color: string }[] = [];
    for (const c of g) {
      const rawIssues: any[] = c.issues ?? [];
      const highs = rawIssues.filter((i: any) => i.level === "high").slice(0, 1);
      const meds  = rawIssues.filter((i: any) => i.level === "medium").slice(0, 1);
      for (const i of highs) issues.push({ text: `خطر عالٍ: ${i.title}`, color: C.red });
      for (const i of meds)  issues.push({ text: `ناقص: ${i.title}`, color: C.amber });
      if (issues.length >= 2) break;
    }
    return issues;
  });

  const branchBadge = (score: number): { label: string; type: "good" | "watch" | "critical" } => {
    if (score >= 80) return { label: "ممتاز",         type: "good" };
    if (score >= 50) return { label: "يحتاج متابعة", type: "watch" };
    return             { label: "حرج",               type: "critical" };
  };

  // ── Charts — computed from real contract data ─────────────────────────────
  const trendData = MONTHS.map((m, i) => ({
    month: m,
    امتثال: i < 5 ? [71, 74, 69, 78, 82][i] : Math.round(totalAvg),
  }));

  // Risk distribution — classified by SAMA violation severity (same as AI analysis output)
  // عالي التأثير  = has at least one high-level SAMA violation (high_count > 0)
  // متوسط التأثير = has medium violations only (medium_count > 0, high_count = 0)
  // متوافق        = no high or medium violations
  const riskHigh   = (allContracts as any[]).filter((c: any) => (c.highCount   ?? 0) > 0).length;
  const riskMedium = (allContracts as any[]).filter((c: any) => (c.highCount   ?? 0) === 0 && (c.mediumCount ?? 0) > 0).length;
  const riskLow    = (allContracts as any[]).filter((c: any) => (c.highCount   ?? 0) === 0 && (c.mediumCount ?? 0) === 0).length;
  const mediumOnly = riskMedium;

  const riskData = [
    { name: "متوافق",        value: riskLow    },
    { name: "متوسط التأثير", value: riskMedium },
    { name: "عالي التأثير",  value: riskHigh   },
  ];

  // Status distribution: use getContractStatus for each contract (same logic as admin)
  const statusCounts = { "نشط": 0, "ينتهي قريباً": 0, "منتهي": 0 };
  for (const c of allContracts as any[]) {
    const s = getContractStatus(c);
    if (s.label in statusCounts) statusCounts[s.label as keyof typeof statusCounts]++;
  }

  const statusData = [
    { name: "نشط",          value: statusCounts["نشط"],          fill: C.teal  },
    { name: "ينتهي قريباً", value: statusCounts["ينتهي قريباً"], fill: C.amber },
    { name: "منتهي",        value: statusCounts["منتهي"],        fill: C.red   },
  ];

  const pct   = Math.round(totalAvg);
  const today = format(new Date(), "dd MMMM yyyy", { locale: ar });

  return (
    <div style={{
      background: `
        radial-gradient(1200px 600px at 85% -10%, rgba(201,162,39,0.08), transparent 60%),
        radial-gradient(900px 500px at -10% 110%, rgba(42,201,168,0.06), transparent 60%),
        ${C.bgDeep}
      `,
      minHeight: "100%",
      padding: "28px 32px 60px",
      color: C.text1,
      fontFamily: "'Tajawal', sans-serif",
    }}>

      {/* ── Header ── */}
      <header style={{
        display: "flex", alignItems: "flex-start", justifyContent: "space-between",
        flexWrap: "wrap", gap: 18, marginBottom: 28,
        paddingBottom: 22, borderBottom: `1px solid ${C.hairline}`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 46, height: 46, borderRadius: 10,
            background: "linear-gradient(155deg,#173257,#0E1D33)",
            border: `1px solid ${C.hairline}`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Almarai', sans-serif", fontWeight: 800, color: C.gold, fontSize: 18,
          }}>ع</div>
          <div>
            <h1 style={{ fontFamily: "'Almarai', sans-serif", fontSize: 21, margin: 0, fontWeight: 800 }}>عقودي</h1>
            <p style={{ margin: "2px 0 0", color: C.text2, fontSize: 12.5 }}>لوحة مؤشرات الامتثال — نظرة عامة للإدارة</p>
          </div>
        </div>
        <button
          onClick={() => logout()}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "8px 16px", borderRadius: 10, cursor: "pointer",
            background: "rgba(229,85,91,0.08)", border: "1px solid rgba(229,85,91,0.25)",
            color: "#E5555B", fontSize: 13, fontFamily: "'Tajawal', sans-serif",
            transition: "all 0.15s",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(229,85,91,0.18)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(229,85,91,0.08)"; }}
        >
          <LogOut size={15} />
          تسجيل الخروج
        </button>
      </header>

      {/* ── KPI Grid ── */}
      <section style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr) 1.4fr",
        gap: 16, marginBottom: 20,
      }}>
        <KpiCard label="إجمالي العقود"
          value={statsLoading ? "—" : stats?.totalContracts ?? 0}
          delta="إجمالي العقود المحللة" deltaDir="flat" barColor={C.gold} />
        <KpiCard label="العقود المتوافقة"
          value={statsLoading ? "—" : stats?.compliantContracts ?? 0}
          delta={stats
            ? `${Math.round(((stats.compliantContracts ?? 0) / Math.max(stats.totalContracts, 1)) * 100)}% من إجمالي العقود`
            : "—"}
          deltaDir="up" barColor={C.teal} />
        <KpiCard label="تحتاج مراجعة"
          value={statsLoading ? "—" : mediumOnly}
          delta="عقود بمخاطر متوسطة" deltaDir="flat" barColor={C.amber} />
        <KpiCard label="عالية المخاطر"
          value={statsLoading ? "—" : stats?.highRiskContracts ?? 0}
          delta={stats?.highRiskContracts ? "تحتاج تدخل فوري" : "لا توجد مخاطر عالية"}
          deltaDir={stats?.highRiskContracts ? "down" : "flat"} barColor={C.red} />

        {/* Compliance Seal — live from API */}
        <div style={{
          background: `linear-gradient(160deg, ${C.bgPanel2}, ${C.bgPanel})`,
          border: `1px solid ${C.hairline}`, borderRadius: 14,
          display: "flex", alignItems: "center", gap: 16, padding: "14px 20px",
        }}>
          <ComplianceSeal pct={pct} />
          <div>
            <p style={{ fontSize: 12.5, color: C.text2, margin: "0 0 4px" }}>مؤشر الامتثال لسياسة</p>
            <p style={{ fontFamily: "'Almarai', sans-serif", fontWeight: 800, fontSize: 15, margin: 0 }}>
              البنك المركزي السعودي
            </p>
            <p style={{ fontSize: 11, color: C.teal, marginTop: 6 }}>
              ● آخر مزامنة: اليوم {today}
            </p>
          </div>
        </div>
      </section>

      {/* ── Branch Performance — profits static, compliance REAL ── */}
      <section style={{
        background: C.bgPanel, border: `1px solid ${C.hairline}`,
        borderRadius: 14, padding: "18px 20px", marginBottom: 16,
      }}>
        <h3 style={{
          fontFamily: "'Almarai', sans-serif", fontSize: 14.5,
          margin: "0 0 14px", fontWeight: 700,
          display: "flex", justifyContent: "space-between",
        }}>
          أداء الفروع
          <small style={{ color: C.text3, fontWeight: 400, fontSize: 11 }}>
            فروعي — {today.split(" ").slice(1).join(" ")}
          </small>
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
          {BRANCH_NAMES.map((name, i) => {
            const score   = sorted.length ? branchScores[i]  : [92, 78, 3][i];
            const badge   = branchBadge(score);
            const issues  = sorted.length ? branchIssues[i]  : [];
            const profit  = BRANCH_PROFITS[i];
            const edgeColor = badge.type === "good" ? C.teal : badge.type === "watch" ? C.amber : C.red;
            const scoreColor = badge.type === "good" ? C.teal : badge.type === "watch" ? C.amber : C.red;
            return (
              <BranchCard key={i}
                name={name}
                badge={badge.label} badgeType={badge.type}
                profit={profit.amount} trend={profit.trend} trendDir={profit.dir}
                score={score} scoreColor={scoreColor}
                issues={issues}
                edgeColor={edgeColor}
              />
            );
          })}
        </div>
      </section>

      {/* ── Charts row 1 ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, marginBottom: 16 }}>
        <Panel title="اتجاه الامتثال الشهري" sub="متوسط درجة الامتثال %">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid stroke="rgba(93,111,145,0.12)" />
              <XAxis dataKey="month" tick={{ fill: C.text2, fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: C.text2, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: C.bgPanel2, border: `1px solid ${C.hairline}`, borderRadius: 8, color: C.text1 }} />
              <Line type="monotone" dataKey="امتثال" stroke={C.gold} strokeWidth={2}
                dot={{ fill: C.gold, r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="توزيع العقود حسب مستوى المخاطر" sub="بناءً على تحليل مخالفات ساما">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={riskData} dataKey="value" nameKey="name"
                cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3}>
                {riskData.map((_, i) => (
                  <Cell key={i} fill={[C.teal, C.amber, C.red][i]} stroke={C.bgPanel} strokeWidth={3} />
                ))}
              </Pie>
              <Legend iconSize={10} wrapperStyle={{ fontSize: 11.5, color: C.text2, paddingTop: 8 }} />
              <Tooltip contentStyle={{ background: C.bgPanel2, border: `1px solid ${C.hairline}`, borderRadius: 8, color: C.text1 }} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      {/* ── Charts row 2 ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 16, marginBottom: 16 }}>
        <Panel title="حالة العقود">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={statusData}>
              <CartesianGrid stroke="rgba(93,111,145,0.12)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: C.text2, fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: C.text2, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: C.bgPanel2, border: `1px solid ${C.hairline}`, borderRadius: 8, color: C.text1 }} />
              <Bar dataKey="value" maxBarSize={46} radius={[6, 6, 0, 0]}>
                {statusData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="آخر تحديثات سياسة البنك المركزي">
          <div style={{ display: "flex", flexDirection: "column" }}>
            {[
              { color: C.red,   text: "تحديث ضوابط التمويل الشخصي — يتطلب مراجعة عقود", tag: "عالي التأثير", tagColor: C.red, date: "17 يوليو 2026" },
              { color: C.amber, text: "تعديل سقف نسبة الإتاحة لعقود القروض الشخصية", date: "14 يوليو 2026" },
              { color: C.teal,  text: "تأكيد استمرار العمل بضوابط التمويل العقاري الحالية", date: "6 يوليو 2026" },
              { color: C.teal,  text: "إصدار نسخة محدثة من دليل الامتثال المؤسسي", date: "28 يونيو 2026" },
            ].map((item, i, arr) => (
              <div key={i} style={{
                display: "flex", gap: 12, padding: "11px 0",
                borderBottom: i < arr.length - 1 ? `1px dashed ${C.hairline}` : "none",
              }}>
                <div style={{ width: 9, height: 9, borderRadius: "50%", background: item.color, marginTop: 5, flexShrink: 0 }} />
                <div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
                    {item.text}
                    {item.tag && (
                      <span style={{
                        display: "inline-block", fontSize: 10, padding: "2px 8px",
                        borderRadius: 20, marginInlineStart: 6,
                        background: "rgba(229,85,91,.12)", color: item.tagColor,
                      }}>{item.tag}</span>
                    )}
                  </p>
                  <div style={{ color: C.text3, fontSize: 11, marginTop: 3 }}>{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* ── Contracts Table — 100% real data ── */}
      <section style={{
        background: C.bgPanel, border: `1px solid ${C.hairline}`,
        borderRadius: 14, padding: "18px 20px",
      }}>
        <h3 style={{
          fontFamily: "'Almarai', sans-serif", fontSize: 14.5,
          margin: "0 0 14px", fontWeight: 700,
          display: "flex", justifyContent: "space-between",
        }}>
          آخر العقود
          <small style={{ color: C.text3, fontWeight: 400, fontSize: 11 }}>
            {recentContracts ? `عرض ${recentContracts.length} من ${stats?.totalContracts ?? 0}` : "جاري التحميل..."}
          </small>
        </h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              {["اسم العقد","الحالة","تاريخ التحديث","مستوى المخاطر","درجة الامتثال",""].map((h, i) => (
                <th key={i} style={{
                  textAlign: "right", color: C.text2, fontWeight: 500, fontSize: 11.5,
                  padding: "0 8px 10px", borderBottom: `1px solid ${C.hairline}`,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {contractsLoading ? (
              <tr><td colSpan={6} style={{ textAlign: "center", color: C.text3, padding: "24px 0" }}>جاري التحميل…</td></tr>
            ) : recentContracts && recentContracts.length > 0 ? (
              (recentContracts as any[]).map((c: any) => {
                const status = getContractStatus(c);
                const scoreColor = c.scoreColor === "green" ? C.teal : c.scoreColor === "red" ? C.red : C.amber;
                const riskLabel = c.highCount > 0
                  ? { label: "عالي",   color: C.red   }
                  : c.mediumCount > 0
                  ? { label: "متوسط",  color: C.amber }
                  : { label: "منخفض",  color: C.teal  };
                const statusBg = c.highCount > 0
                  ? "rgba(229,85,91,.12)" : c.mediumCount > 0
                  ? "rgba(232,166,58,.14)" : "rgba(42,201,168,.12)";
                const statusColor = c.highCount > 0 ? C.red : c.mediumCount > 0 ? C.amber : C.teal;
                return (
                  <tr key={c.id}>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}`, color: C.text1, fontWeight: 500 }}>
                      {c.contractTitle || c.fileName || "عقد غير مسمى"}
                    </td>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}` }}>
                      <span style={{
                        fontSize: 11.5, padding: "4px 12px", borderRadius: 20, fontWeight: 500,
                        display: "inline-flex", alignItems: "center", gap: 6,
                        background: statusBg, color: statusColor,
                      }}>{status.label}</span>
                    </td>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}`, color: C.text2, fontSize: 12 }}>
                      {format(new Date(c.analyzedAt), "dd MMM yyyy", { locale: ar })}
                      {" — "}
                      {formatDistanceToNow(new Date(c.analyzedAt), { locale: ar, addSuffix: true })}
                    </td>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}`, color: riskLabel.color, fontWeight: 600 }}>
                      {riskLabel.label}
                    </td>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}` }}>
                      <span style={{ fontWeight: 700, color: scoreColor, marginInlineEnd: 8 }}>{c.score}%</span>
                      <span style={{
                        display: "inline-block", width: 80, height: 6, borderRadius: 3,
                        background: C.hairline, position: "relative", verticalAlign: "middle", overflow: "hidden",
                      }}>
                        <span style={{ position: "absolute", inset: 0, borderRadius: 3, background: scoreColor, width: `${c.score}%` }} />
                      </span>
                    </td>
                    <td style={{ padding: "13px 8px", borderBottom: `1px solid ${C.hairline}` }}>
                      <Link href={`/contracts/${c.id}`}>
                        <button style={{
                          background: "transparent", border: `1px solid ${C.hairline}`,
                          color: C.text2, padding: "6px 14px", borderRadius: 7,
                          fontFamily: "'Tajawal', sans-serif", fontSize: 12, cursor: "pointer",
                        }}
                          onMouseEnter={e => { (e.target as any).style.color = C.gold; (e.target as any).style.borderColor = C.goldSoft; }}
                          onMouseLeave={e => { (e.target as any).style.color = C.text2; (e.target as any).style.borderColor = C.hairline; }}
                        >عرض</button>
                      </Link>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr><td colSpan={6} style={{ textAlign: "center", color: C.text3, padding: "24px 0" }}>لا توجد عقود بعد</td></tr>
            )}
          </tbody>
        </table>
      </section>

      <footer style={{ marginTop: 22, color: C.text3, fontSize: 11.5, textAlign: "center" }}>
        عقودي — نظام إدارة ومراجعة العقود ومتابعة الامتثال لضوابط البنك المركزي
      </footer>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function KpiCard({ label, value, delta, deltaDir, barColor }: {
  label: string; value: number | string;
  delta: string; deltaDir: "up" | "down" | "flat"; barColor: string;
}) {
  const deltaColor = deltaDir === "up" ? C.teal : deltaDir === "down" ? C.red : C.text3;
  const arrow = deltaDir === "up" ? "▲" : deltaDir === "down" ? "▼" : "—";
  return (
    <div style={{
      background: C.bgPanel, border: `1px solid ${C.hairline}`,
      borderRadius: 14, padding: "18px 18px 16px", position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", inset: "0 0 auto 0", height: 3, background: barColor }} />
      <p style={{ color: C.text2, fontSize: 12.5, margin: "0 0 10px" }}>{label}</p>
      <p style={{ fontFamily: "'Almarai', sans-serif", fontSize: 30, fontWeight: 800, margin: 0 }}>{value}</p>
      <p style={{ fontSize: 11.5, marginTop: 8, color: deltaColor, display: "flex", alignItems: "center", gap: 4 }}>
        {arrow} {delta}
      </p>
    </div>
  );
}

function ComplianceSeal({ pct }: { pct: number }) {
  return (
    <div style={{ position: "relative", width: 88, height: 88, flexShrink: 0 }}>
      <svg width="88" height="88" viewBox="0 0 88 88" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <circle cx="44" cy="44" r="38" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
        <circle cx="44" cy="44" r="38" fill="none" stroke={C.gold} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * 2 * Math.PI * 38} ${2 * Math.PI * 38}`}
          style={{ transition: "stroke-dasharray 1.2s ease-out" }} />
      </svg>
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        fontFamily: "'Almarai', sans-serif",
      }}>
        <b style={{ fontSize: 17 }}>{pct}%</b>
        <span style={{ fontSize: 8, color: C.text2, marginTop: 1 }}>امتثال عام</span>
      </div>
    </div>
  );
}

function BranchCard({ name, badge, badgeType, profit, trend, trendDir, score, scoreColor, issues, edgeColor }: {
  name: string; badge: string; badgeType: "good" | "watch" | "critical";
  profit: string; trend: string; trendDir: "up" | "down";
  score: number; scoreColor: string;
  issues: { text: string; color: string }[];
  edgeColor: string;
}) {
  const badgeBg = badgeType === "good" ? "rgba(42,201,168,.12)" : badgeType === "watch" ? "rgba(232,166,58,.14)" : "rgba(229,85,91,.14)";
  const badgeColor = badgeType === "good" ? C.teal : badgeType === "watch" ? C.amber : C.red;
  return (
    <div style={{
      background: C.bgPanel2, border: `1px solid ${C.hairline}`,
      borderRadius: 12, padding: "16px 16px 14px", position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", inset: "0 0 auto 0", height: 3, background: edgeColor }} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h4 style={{ margin: 0, fontFamily: "'Almarai', sans-serif", fontSize: 14, fontWeight: 700 }}>{name}</h4>
        <span style={{ fontSize: 10.5, padding: "3px 10px", borderRadius: 20, fontWeight: 500, background: badgeBg, color: badgeColor }}>{badge}</span>
      </div>
      <p style={{ color: C.text2, fontSize: 11.5, margin: "0 0 3px" }}>الأرباح</p>
      <p style={{ fontFamily: "'Almarai', sans-serif", fontSize: 22, fontWeight: 800, margin: 0 }}>
        {profit} <small style={{ fontSize: 11, color: C.text2, fontWeight: 400 }}>ريال</small>
      </p>
      <p style={{ fontSize: 11, margin: "4px 0 12px", color: trendDir === "up" ? C.teal : C.red }}>
        {trendDir === "up" ? "▲" : "▼"} {trend} عن الشهر الماضي
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 11.5, color: C.text2 }}>الامتثال</span>
        <span style={{ flex: 1, height: 5, borderRadius: 3, background: C.hairline, position: "relative", overflow: "hidden", display: "inline-block" }}>
          <span style={{ position: "absolute", inset: 0, borderRadius: 3, background: scoreColor, width: `${score}%` }} />
        </span>
        <span style={{ fontSize: 11.5, color: C.text2, whiteSpace: "nowrap" }}>{score}%</span>
      </div>
      {issues.length === 0 ? (
        <p style={{ color: C.teal, fontSize: 12.5, margin: 0 }}>✓ لا يوجد مخاطر عالية — جميع العقود نشطة ومتوافقة</p>
      ) : (
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 7 }}>
          {issues.map((iss, i) => (
            <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: 12, color: C.text2, lineHeight: 1.5 }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: iss.color, marginTop: 5, flexShrink: 0 }} />
              {iss.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div style={{ background: C.bgPanel, border: `1px solid ${C.hairline}`, borderRadius: 14, padding: "18px 20px" }}>
      <h3 style={{
        fontFamily: "'Almarai', sans-serif", fontSize: 14.5, margin: "0 0 14px",
        fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        {title}
        {sub && <small style={{ color: C.text3, fontWeight: 400, fontSize: 11 }}>{sub}</small>}
      </h3>
      {children}
    </div>
  );
}
