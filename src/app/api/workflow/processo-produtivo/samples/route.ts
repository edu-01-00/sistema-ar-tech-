import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const q = request.nextUrl.searchParams.get("q")?.trim();
    const fieldCollectionId = request.nextUrl.searchParams.get("fieldCollectionId")?.trim();
    const samples = await prisma.sample.findMany({
      where: {
        ...(fieldCollectionId ? { fieldCollectionId } : {}),
        ...(q
          ? {
              OR: [
                { code: { contains: q, mode: "insensitive" as const } },
                { parameterLabel: { contains: q, mode: "insensitive" as const } },
                { fieldCollection: { code: { contains: q, mode: "insensitive" as const } } },
              ],
            }
          : {}),
      },
      include: {
        fieldCollection: {
          select: { code: true, pointLabel: true, serviceOrder: { select: { code: true, proposal: { select: { client: { select: { corporateName: true } } } } } } },
        },
      },
      orderBy: { code: "asc" },
    });
    return NextResponse.json({ samples });
  } catch (error) {
    return handleApiError(error);
  }
}
