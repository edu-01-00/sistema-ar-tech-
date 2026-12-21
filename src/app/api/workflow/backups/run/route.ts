import { NextResponse } from "next/server";
import { requirePermission, handleApiError } from "@/lib/api-helpers";
import { runBackup } from "@/lib/services/backup-service";

export async function POST() {
  try {
    const session = await requirePermission("workflow_sgq.manage");
    const log = await runBackup("MANUAL", session.user.id);
    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
