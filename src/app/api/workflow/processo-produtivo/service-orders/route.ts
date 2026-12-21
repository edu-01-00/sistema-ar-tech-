import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const status = request.nextUrl.searchParams.get("status")?.trim();
    const serviceOrders = await prisma.serviceOrder.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { code: { contains: q, mode: "insensitive" as const } },
                { proposal: { code: { contains: q, mode: "insensitive" as const } } },
                { proposal: { client: { corporateName: { contains: q, mode: "insensitive" as const } } } },
              ],
            }
          : {}),
      },
      include: {
        proposal: { select: { code: true, client: { select: { corporateName: true, tradeName: true } } } },
        analyzedBy: { select: { name: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ serviceOrders });
  } catch (error) {
    return handleApiError(error);
  }
}
