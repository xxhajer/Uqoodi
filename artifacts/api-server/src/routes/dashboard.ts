import { Router, type IRouter } from "express";
import { db, contractsTable } from "@workspace/db";
import { sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [stats] = await db
    .select({
      totalContracts: sql<number>`count(*)::int`,
      compliantContracts: sql<number>`count(*) filter (where score >= 70)::int`,
      highRiskContracts: sql<number>`count(*) filter (where high_count > 0)::int`,
      avgComplianceScore: sql<number>`coalesce(avg(score), 0)::float`,
    })
    .from(contractsTable);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [recentRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contractsTable)
    .where(sql`analyzed_at >= ${sevenDaysAgo.toISOString()}`);

  res.json({
    totalContracts: stats?.totalContracts ?? 0,
    compliantContracts: stats?.compliantContracts ?? 0,
    highRiskContracts: stats?.highRiskContracts ?? 0,
    avgComplianceScore: Math.round((stats?.avgComplianceScore ?? 0) * 10) / 10,
    recentUpdates: recentRow?.count ?? 0,
  });
});

router.get("/dashboard/recent", async (_req, res): Promise<void> => {
  const contracts = await db
    .select()
    .from(contractsTable)
    .orderBy(desc(contractsTable.analyzedAt))
    .limit(5);
  res.json(contracts);
});

export default router;
