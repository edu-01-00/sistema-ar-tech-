import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const productionProcesses = await prisma.productionProcess.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { code: { contains: q, mode: "insensitive" as const } },
                { serviceOrder: { code: { contains: q, mode: "insensitive" as const } } },
                { serviceOrder: { proposal: { client: { corporateName: { contains: q, mode: "insensitive" as const } } } } },
              ],
            }
          : {}),
      },
      include: {
        serviceOrder: { select: { code: true, matrix: true, proposal: { select: { code: true, client: { select: { corporateName: true } } } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ productionProcesses });
  } catch (error) {
    return handleApiError(error);
  }
}
