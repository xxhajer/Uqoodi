import { Router, type IRouter } from "express";
import { db, contractsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GoogleGenAI } from "@google/genai";

const router: IRouter = Router();

function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY must be set");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

router.get("/contracts", async (_req, res): Promise<void> => {
  const contracts = await db
    .select()
    .from(contractsTable)
    .orderBy(desc(contractsTable.analyzedAt));
  res.json(contracts);
});

router.post("/contracts", async (req, res): Promise<void> => {
  const { text, options, fileName } = req.body;
  if (!text || !text.trim()) {
    res.status(400).json({ error: "نص العقد مطلوب" });
    return;
  }
  if (!options || options.length === 0) {
    res.status(400).json({ error: "يجب اختيار نطاق تحليل واحد على الأقل" });
    return;
  }

  let parsed: {
    score: number;
    scoreLabel: string;
    scoreColor: string;
    contractTitle: string;
    expirationDate?: string | null;
    issues: Array<{ level: string; title: string; description: string; samaRef?: string }>;
  };

  try {
    const prompt = `أنت محلل قانوني متخصص في لوائح البنك المركزي السعودي (ساما) وعقود البنوك السعودية.

قم بتحليل العقد التالي وإرجاع النتائج بصيغة JSON فقط بدون أي نص إضافي أو backticks.

نطاق التحليل: ${options.join(", ")}

العقد:
"""
${(text as string).substring(0, 8000)}
"""

أرجع JSON بهذا الشكل بالضبط:
{
  "score": <رقم 0-100 يمثل نسبة الامتثال>,
  "scoreLabel": "<وصف: ممتاز/جيد/يحتاج مراجعة/خطر>",
  "scoreColor": "<gold أو green أو yellow أو red>",
  "contractTitle": "<نوع العقد>",
  "expirationDate": "<تاريخ انتهاء العقد بصيغة YYYY-MM-DD، أو null إذا لم يُذكر في العقد>",
  "issues": [
    {
      "level": "<high أو medium أو low>",
      "title": "<عنوان المشكلة>",
      "description": "<شرح سبب الخطورة>",
      "samaRef": "<رقم أو اسم لائحة ساما>"
    }
  ]
}

قواعد: high=مخالفة صريحة للوائح ساما، medium=غموض أو خطر محتمل، low=توصية للتحسين.
أعطِ على الأقل 5 نتائج من مستويات مختلفة.
للـ expirationDate: استخرج تاريخ انتهاء العقد من النص إذا ذُكر صراحةً، وإلا أرجع null.`;

    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 8192 },
    });

    const raw = response.text ?? "";
    const clean = raw.replace(/```json|```/g, "").trim();
    parsed = JSON.parse(clean);
  } catch (err: any) {
    const message = err?.message ?? "خطأ في تحليل العقد";
    res.status(500).json({ error: message });
    return;
  }

  const issues = parsed.issues ?? [];
  const highCount = issues.filter((i) => i.level === "high").length;
  const mediumCount = issues.filter((i) => i.level === "medium").length;
  const lowCount = issues.filter((i) => i.level === "low").length;

  const sessionData = req.session as { userId?: number };
  const userId = sessionData.userId ?? null;

  const [contract] = await db
    .insert(contractsTable)
    .values({
      userId,
      fileName: (fileName as string | undefined) ?? null,
      contractTitle: parsed.contractTitle ?? "عقد غير محدد",
      score: parsed.score ?? 0,
      scoreLabel: parsed.scoreLabel ?? "غير معروف",
      scoreColor: parsed.scoreColor ?? "gold",
      analysisOptions: options as string[],
      issues,
      highCount,
      mediumCount,
      lowCount,
      expirationDate: parsed.expirationDate ?? null,
    })
    .returning();

  res.status(201).json(contract);
});

router.get("/contracts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const [contract] = await db
    .select()
    .from(contractsTable)
    .where(eq(contractsTable.id, id));
  if (!contract) {
    res.status(404).json({ error: "العقد غير موجود" });
    return;
  }
  res.json(contract);
});

router.delete("/contracts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "معرف غير صالح" });
    return;
  }
  const [deleted] = await db
    .delete(contractsTable)
    .where(eq(contractsTable.id, id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "العقد غير موجود" });
    return;
  }
  res.sendStatus(204);
});

export default router;
