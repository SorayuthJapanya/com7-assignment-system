// lib/score-cycle.ts
//
// จุดเดียวที่ตัดสินว่า "คะแนนรอบปัจจุบันเริ่มนับตั้งแต่เมื่อไหร่"
// ทุก route ที่รวมคะแนนต้องใช้ helper จากไฟล์นี้ ไม่อย่างนั้นแต่ละหน้าจะแสดงคะแนนไม่ตรงกัน
//
// การรีเซ็ตไม่ลบข้อมูล Score/Assignment เลย แค่เลื่อนวันเริ่มนับ โดยยึดค่าที่ใหม่กว่าระหว่าง
//   - วันรีเซ็ตประจำปี (ทุกคน)  -> AppSetting "score_cycle_start"
//   - วันรีเซ็ตรายคน           -> User.resetAt
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { NEGATIVE_CYCLE_KEY } from "@/lib/score-constants";
import { BONUS_CYCLE_KEY, BONUS_RANK_SNAPSHOT_KEY } from "@/lib/bonus-cycle";

const SCORE_CYCLE_KEY = "score_cycle_start";

/** ต้องส่งคำนี้มาด้วยถึงจะรีเซ็ตทุกคนได้ (กันกดพลาด) */
export const RESET_CONFIRM_WORD = "RESET";

type Db = typeof prisma | Prisma.TransactionClient;

/** วันที่รีเซ็ตประจำปีล่าสุด (null = ยังไม่เคยรีเซ็ต) */
export async function getScoreCycleStart(db: Db = prisma): Promise<Date | null> {
  const setting = await db.appSetting.findUnique({ where: { key: SCORE_CYCLE_KEY } });
  if (!setting) return null;
  const parsed = new Date(setting.value);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/** ค่าที่ใหม่กว่าระหว่างวันรีเซ็ตรายคนกับวันรีเซ็ตประจำปี */
export function resolveScoreCutoff(
  resetAt: Date | null | undefined,
  cycleStart: Date | null,
): Date | null {
  if (!resetAt) return cycleStart;
  if (!cycleStart) return resetAt;
  return resetAt > cycleStart ? resetAt : cycleStart;
}

export async function getUserScoreCutoff(userId: string, db: Db = prisma): Promise<Date | null> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { resetAt: true } });
  return resolveScoreCutoff(user?.resetAt, await getScoreCycleStart(db));
}

/** คะแนนรวมรอบปัจจุบันของผู้ใช้ (ไม่ต่ำกว่า 0) */
export async function getUserTotalScore(userId: string, db: Db = prisma): Promise<number> {
  const cutoff = await getUserScoreCutoff(userId, db);
  const agg = await db.score.aggregate({
    where: { recipient_id: userId, ...(cutoff ? { createdAt: { gt: cutoff } } : {}) },
    _sum: { score: true },
  });
  return Math.max(0, agg._sum.score ?? 0);
}

/**
 * ช่วงเวลาที่จบไปแล้ว (เช่น เลือกดูเดือนเก่า) ให้แสดงคะแนนจริงของช่วงนั้น ไม่ตัดด้วยวันรีเซ็ต
 * ช่วงที่ยังไม่จบ หรือไม่ได้เลือกช่วง ถือเป็นรอบปัจจุบันและต้องตัดด้วยวันรีเซ็ต
 */
export function isClosedPeriod(endDate: Date | null, now: Date): boolean {
  return endDate !== null && endDate < now;
}

export async function getScoreCycleInfo(): Promise<{
  cycleStart: Date | null;
  resetBy: string | null;
}> {
  const [cycleStart, setting] = await Promise.all([
    getScoreCycleStart(),
    prisma.appSetting.findUnique({ where: { key: SCORE_CYCLE_KEY } }),
  ]);
  const admin = setting?.updatedBy
    ? await prisma.user.findUnique({
        where: { id: setting.updatedBy },
        select: { nickname: true, username: true },
      })
    : null;

  return { cycleStart, resetBy: admin ? admin.nickname || admin.username : null };
}

/** ฐาน Level ของภารกิจ Level Up ต้องกลับไป Level แรก ไม่งั้นต้องไต่ให้เกิน Level ปีที่แล้วก่อนถึงจะสำเร็จ */
function levelUpWindowReset(now: Date) {
  return { windowStart: now, referenceLevelIdx: 0 };
}

/** รีเซ็ตคะแนนรายคน */
export async function resetUserScoreCycle(userId: string): Promise<void> {
  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { resetAt: now } }),
    prisma.missionWindow.updateMany({
      where: { userId, missionId: "level-up" },
      data: levelUpWindowReset(now),
    }),
  ]);
}

/**
 * รีเซ็ตประจำปี: คะแนนรวม, Level, Negative Points, เวลาส่งช้าสะสม และ Early Bird ของทุกคน
 * ทำใน transaction เดียวและใช้เวลาเดียวกันทั้งหมด จะได้ไม่มีสถานะรีเซ็ตไปแค่บางส่วน
 */
export async function resetAllScoreCycles(adminId: string): Promise<Date> {
  const now = new Date();
  const value = now.toISOString();

  await prisma.$transaction([
    ...[SCORE_CYCLE_KEY, NEGATIVE_CYCLE_KEY, BONUS_CYCLE_KEY].map((key) =>
      prisma.appSetting.upsert({
        where: { key },
        update: { value, updatedBy: adminId },
        create: { key, value, updatedBy: adminId },
      }),
    ),
    prisma.appSetting.deleteMany({ where: { key: BONUS_RANK_SNAPSHOT_KEY } }),
    prisma.missionWindow.updateMany({
      where: { missionId: "level-up" },
      data: levelUpWindowReset(now),
    }),
  ]);

  return now;
}
