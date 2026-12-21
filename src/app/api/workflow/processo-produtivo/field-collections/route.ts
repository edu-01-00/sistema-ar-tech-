import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const serviceOrderId = request.nextUrl.searchParams.get("serviceOrderId")?.trim();
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const fieldCollections = await prisma.fieldCollection.findMany({
      where: {
        ...(serviceOrderId ? { serviceOrderId } : {}),
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { code: { contains: q, mode: "insensitive" as const } },
                { pointLabel: { contains: q, mode: "insensitive" as const } },
                { serviceOrder: { code: { contains: q, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      },
      include: {
        serviceOrder: { select: { code: true, matrix: true, proposal: { select: { client: { select: { corporateName: true } } } } } },
        technician: { select: { name: true } },
        samples: { select: { id: true } },
      },
      orderBy: { scheduledAt: "asc" },
    });
    return NextResponse.json({ fieldCollections });
  } catch (error) {
    return handleApiError(error);
  }
}
