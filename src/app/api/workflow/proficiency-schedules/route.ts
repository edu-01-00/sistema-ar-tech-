import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { proficiencyScheduleSchema } from "@/lib/validations/workflow-sgq";

export async function GET(request: NextRequest) {
  try {
    await requirePermission("workflow_sgq.view");
    const year = request.nextUrl.searchParams.get("year");
    const schedules = await prisma.proficiencySchedule.findMany({
      where: year ? { year: Number(year) } : {},
      orderBy: [{ year: "desc" }, { testName: "asc" }],
    });
    return NextResponse.json({ schedules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(proficiencyScheduleSchema, await request.json());
    const schedule = await prisma.proficiencySchedule.create({
      data: { ...data, method: data.method || null, provider: data.provider || null, frequency: data.frequency || null, status: data.status || null, createdById: session.user.id },
    });
    await writeAuditLog({
      userId: session.user.id,
      action: "CREATE",
      entityType: "ProficiencySchedule",
      entityId: schedule.id,
      description: `Cronograma de Proficiência "${schedule.testName}" (${schedule.year}) cadastrado.`,
    });
    return NextResponse.json({ schedule }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
