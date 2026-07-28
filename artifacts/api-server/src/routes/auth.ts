import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    userId: number;
    username: string;
  }
}

const router: IRouter = Router();

router.post("/auth/signup", async (req, res): Promise<void> => {
  const { username, password, email, department } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "اسم المستخدم وكلمة المرور مطلوبان" });
    return;
  }
  try {
    const [user] = await db
      .insert(usersTable)
      .values({ username, password, email, department })
      .returning();
    req.session.userId = user.id;
    req.session.username = user.username;
    res.status(201).json({
      message: "تم إنشاء الحساب بنجاح",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        department: user.department,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch {
    res.status(400).json({ error: "اسم المستخدم مسجّل مسبقاً" });
  }
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "جميع الحقول مطلوبة" });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));

  if (!user || user.password !== password) {
    res.status(401).json({ error: "البيانات غير صحيحة" });
    return;
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  res.json({
    message: "تم تسجيل الدخول بنجاح",
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      department: user.department,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

router.post("/auth/logout", (req, res): void => {
  req.session.destroy(() => {
    res.json({ message: "تم تسجيل الخروج" });
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "غير مصرح" });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.session.userId));
  if (!user) {
    res.status(401).json({ error: "المستخدم غير موجود" });
    return;
  }
  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    department: user.department,
    role: user.role,
    createdAt: user.createdAt,
  });
});

export default router;
