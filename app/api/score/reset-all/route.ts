import { isAuthorize } from "@/lib/middleware";
import { RESET_CONFIRM_WORD, getScoreCycleInfo, resetAllScoreCycles } from "@/lib/score-cycle";
import { NextRequest, NextResponse } from "next/server";

async function requireSuperAdmin(request: NextRequest) {
  const authResult = await isAuthorize(request);
  if (authResult.error) {
    return { denied: NextResponse.json({ error: authResult.error }, { status: authResult.status }) };
  }
  if (authResult.user!.role !== "SUPER_ADMIN") {
    return {
      denied: NextResponse.json(
        { error: "เฉพาะ Super Admin เท่านั้นที่สามารถรีเซ็ตคะแนนได้" },
        { status: 403 },
      ),
    };
  }
  return { user: authResult.user! };
}

// GET: รีเซ็ตประจำปีล่าสุดเมื่อไหร่ โดยใคร
export async function GET(request: NextRequest) {
  try {
    const { denied } = await requireSuperAdmin(request);
    if (denied) return denied;

    return NextResponse.json(await getScoreCycleInfo());
  } catch (error) {
    console.error("Get score cycle info error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: รีเซ็ตคะแนนของทุกคน — ไม่ลบข้อมูลเดิม แค่เริ่มนับใหม่จากตอนนี้
export async function POST(request: NextRequest) {
  try {
    const { denied, user } = await requireSuperAdmin(request);
    if (denied) return denied;

    const body = await request.json().catch(() => null);
    if (body?.confirm !== RESET_CONFIRM_WORD) {
      return NextResponse.json(
        { error: `กรุณาพิมพ์ ${RESET_CONFIRM_WORD} เพื่อยืนยัน` },
        { status: 400 },
      );
    }

    const cycleStart = await resetAllScoreCycles(user.id);
    return NextResponse.json({ message: "รีเซ็ตคะแนนประจำปีสำเร็จ", cycleStart });
  } catch (error) {
    console.error("Reset all scores error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
