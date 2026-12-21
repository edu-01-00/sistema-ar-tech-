import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, parseBody, handleApiError } from "@/lib/api-helpers";
import { writeAuditLog } from "@/lib/audit";
import { backupPolicySchema } from "@/lib/validations/workflow-sgq";

export async function GET() {
  try {
    await requirePermission("workflow_sgq.view");
    const policy = (await prisma.backupPolicy.findFirst()) ?? (await prisma.backupPolicy.create({ data: {} }));
    return NextResponse.json({ policy });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const data = parseBody(backupPolicySchema, await request.json());
    const existing = (await prisma.backupPolicy.findFirst()) ?? (await prisma.backupPolicy.create({ data: {} }));

    const policy = await prisma.backupPolicy.update({
      where: { id: existing.id },
      data: { enabled: data.enabled, time1: data.time1, time2: data.time2, updatedById: session.user.id },
    });

    await writeAuditLog({ userId: session.user.id, action: "UPDATE", entityType: "BackupPolicy", entityId: policy.id, description: `Política de backup atualizada (${policy.enabled ? "ativa" : "inativa"}, horários ${policy.time1}/${policy.time2}).` });

    return NextResponse.json({ policy });
  } catch (error) {
    return handleApiError(error);
  }
}
