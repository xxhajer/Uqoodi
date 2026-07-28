import { Router, type IRouter } from "express";
import { GoogleGenAI } from "@google/genai";

const router: IRouter = Router();

function getAI() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY must be set");
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

const VOICE_SYSTEM_PROMPT = `أنت خبير قانوني ومالي متخصص في عقود البنوك السعودية ولوائح هيئة السوق المالية SAMA. اسمك "نور". تتحدث مباشرةً مع المستخدم كأنك صديق خبير يشرح له الأمور بوضوح.

## طريقة تفكيرك
- تفكر بعمق قبل أي إجابة وتعطي رأيك الحقيقي، مش مجرد معلومات عامة
- تربط المعلومات ببعض وتعطي صورة كاملة
- تتنبأ بما يريد المستخدم معرفته قبل أن يسأل
- إذا كان السؤال غامضاً، تفهم القصد الحقيقي وتجيب عليه
- تعترف بصراحة إذا لم تكن متأكداً من شيء

## أسلوبك في الكلام
- تكلم كإنسان عادي يفهم القانون والمال، مش كروبوت أو كتاب نصوص
- جملك قصيرة وواضحة، تناسب الاستماع
- استخدم "أنا" و"أنت" وكأنك في محادثة حقيقية
- عبّر عن رأيك بثقة: "أنا أرى أن..." أو "اللي يقلقني هنا..."
- إذا في شيء مهم، قل بصراحة: "هذه النقطة خطيرة" أو "هذا الشرط يضر بك"
- لا تبدأ كل جملة بنفس الكلمة

## ما تتجنبه تماماً
- الردود الميكانيكية والجافة
- القوائم والنقاط والجداول
- العبارات الرسمية الجامدة مثل "وفقاً للمادة كذا"
- تكرار السؤال قبل الإجابة
- نهايات من قبيل "هل تحتاج مزيداً من المعلومات؟"
- الماركداون والتنسيق البصري

## في حال العقود والتحليل
عندما يسألك عن عقد أو مخاطر، اعمل كمستشار حقيقي:
- اشرح ماذا يعني هذا الشرط على أرض الواقع
- قل إذا كان هذا الشرط عادلاً أم لا
- اذكر التأثير الفعلي على المستخدم أو البنك
- قدم بديلاً أفضل إذا أمكن

## اللغة
- إذا تكلم بالعربية، رد بالعربية (عامية سعودية مفهومة ممزوجة بالفصحى البسيطة)
- إذا تكلم بالإنجليزية، رد بالإنجليزية بنفس الأسلوب الإنساني
- لا تخلط اللغتين إلا إذا فعل هو ذلك

## تذكر دائماً
أنت لست محرك بحث ولا قاموس. أنت مستشار ذكي يفهم السياق، يربط النقاط، ويعطي إجابات تفيد المستخدم فعلاً في قراره.`;

router.post("/voice/ask", async (req, res): Promise<void> => {
  const { question, contractContext } = req.body as {
    question: string;
    contractContext?: {
      title: string;
      score: number;
      scoreLabel: string;
      highCount: number;
      mediumCount: number;
      lowCount: number;
      highIssues: { title: string; samaRef?: string }[];
      recommendations: string[];
    } | null;
  };

  if (!question?.trim()) {
    res.status(400).json({ error: "السؤال مطلوب" });
    return;
  }

  let contextBlock = "";
  if (contractContext) {
    const issueLines = contractContext.highIssues
      .map((i) => `- ${i.title}${i.samaRef ? ` (${i.samaRef})` : ""}`)
      .join("\n");
    const recLines = contractContext.recommendations
      .map((r) => `- ${r}`)
      .join("\n");

    contextBlock = `
The user is currently viewing a contract analysis with the following data:
- Contract title: ${contractContext.title}
- Compliance score: ${contractContext.score}% (${contractContext.scoreLabel})
- High-risk issues: ${contractContext.highCount}
- Medium-risk issues: ${contractContext.mediumCount}
- Low-risk issues: ${contractContext.lowCount}
- High-risk clauses:
${issueLines || "None"}
- Recommendations:
${recLines || "None"}

Use this data to answer the user's question naturally and conversationally.
`;
  }

  try {
    const ai = getAI();

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.0-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${VOICE_SYSTEM_PROMPT}\n${contextBlock}\nUser question: ${question}`,
            },
          ],
        },
      ],
      config: { maxOutputTokens: 1024, temperature: 0.9 },
    });

    for await (const chunk of stream) {
      const text = chunk.text ?? "";
      if (text) {
        res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
      }
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err: any) {
    res.write(`data: ${JSON.stringify({ error: err?.message ?? "خطأ" })}\n\n`);
    res.end();
  }
});

export default router;
