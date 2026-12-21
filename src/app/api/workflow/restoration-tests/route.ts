import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { restorationTestSchema } from "@/lib/validations/workflow-sgq";

export async function POST(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(restorationTestSchema, await request.json());
    const test = await prisma.restorationTest.create({
      data: { backupLogId: data.backupLogId, testedAt: data.testedAt, result: data.result, notes: data.notes || null, responsibleId: session.user.id },
    });
    await writeAuditLog({ userId: session.user.id, action: "CREATE", entityType: "RestorationTest", entityId: test.id, description: `Teste de restauração registrado (${data.result}).` });
    return NextResponse.json({ test }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
