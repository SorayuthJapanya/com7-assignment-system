import { isAuthorize } from "@/lib/middleware";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// แก้ไข / ลบ assignment หลายรายการพร้อมกัน (ใช้จากหน้า Manage Assignment)
// สิทธิ์เหมือน PUT/DELETE /api/assignment/[id]: SUPER_ADMIN หรือ ADMIN ที่เป็นคนสร้างเท่านั้น
// ถ้ามีรายการไหนไม่มีสิทธิ์ → ปฏิเสธทั้งชุด (ไม่ทำแค่บางส่วน)

const MAX_IDS = 200;

type AuthOk = {
  user: NonNullable<Awaited<ReturnType<typeof isAuthorize>>["user"]>;
  ids: string[];
};

async function authorizeBulk(
  request: NextRequest,
  ids: unknown,
): Promise<AuthOk | NextResponse> {
  const authResult = await isAuthorize(request);
  if (authResult.error) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }
  const authUser = authResult.user!;

  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    !ids.every((id) => typeof id === "string")
  ) {
    return NextResponse.json(
      { error: "ids must be a non-empty array of strings" },
      { status: 400 },
    );
  }
  const uniqueIds = [...new Set(ids as string[])];
  if (uniqueIds.length > MAX_IDS) {
    return NextResponse.json(
      { error: `Cannot process more than ${MAX_IDS} assignments at once` },
      { status: 400 },
    );
  }

  const assignments = await prisma.assignment.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, createdBy: true },
  });

  if (assignments.length !== uniqueIds.length) {
    return NextResponse.json(
      { error: "Some assignments were not found" },
      { status: 404 },
    );
  }

  if (authUser.role !== "SUPER_ADMIN") {
    const notAllowed = assignments.some(
      (a) => !(authUser.role === "ADMIN" && a.createdBy === authUser.username),
    );
    if (notAllowed) {
      return NextResponse.json(
        { error: "You are not authorized to modify some of these assignments" },
        { status: 403 },
      );
    }
  }

  return { user: authUser, ids: uniqueIds };
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, title, description, reward, deadline } = body ?? {};

    const auth = await authorizeBulk(request, ids);
    if (auth instanceof NextResponse) return auth;

    const data: {
      title?: string;
      description?: string;
      reward?: number;
      deadline?: Date;
    } = {};

    if (typeof title === "string" && title.trim()) {
      if (title.length > 100) {
        return NextResponse.json(
          { error: "Title must be at most 100 characters" },
          { status: 400 },
        );
      }
      data.title = title.trim();
    }
    if (typeof description === "string" && description.trim()) {
      data.description = description;
    }
    if (reward !== undefined && reward !== null && reward !== "") {
      const n = Number(reward);
      if (!Number.isInteger(n) || n < 0) {
        return NextResponse.json(
          { error: "Reward must be a non-negative integer" },
          { status: 400 },
        );
      }
      data.reward = n;
    }
    if (deadline) {
      const d = new Date(deadline);
      if (isNaN(d.getTime())) {
        return NextResponse.json({ error: "Invalid deadline" }, { status: 400 });
      }
      data.deadline = d;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Nothing to update" },
        { status: 400 },
      );
    }

    const result = await prisma.assignment.updateMany({
      where: { id: { in: auth.ids } },
      data,
    });

    return NextResponse.json({
      message: `Updated ${result.count} assignment(s) successfully`,
      count: result.count,
    });
  } catch (error) {
    console.error("Bulk update assignment error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const auth = await authorizeBulk(request, body?.ids);
    if (auth instanceof NextResponse) return auth;

    const result = await prisma.assignment.deleteMany({
      where: { id: { in: auth.ids } },
    });

    return NextResponse.json({
      message: `Deleted ${result.count} assignment(s) successfully`,
      count: result.count,
    });
  } catch (error) {
    console.error("Bulk delete assignment error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
