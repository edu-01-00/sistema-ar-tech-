import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const logs = await prisma.backupLog.findMany({
      where: status ? { status: status as never } : {},
      include: { triggeredBy: { select: { name: true } }, restorationTests: true },
      orderBy: { ranAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ logs });
  } catch (error) {
    return handleApiError(error);
  }
}
