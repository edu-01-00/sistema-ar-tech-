import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, handleApiError, ApiError } from "@/lib/api-helpers";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  try {
    await requireAnyPermission(["workflow_processo_produtivo.view", "workflow_processo_produtivo.manage", "workflow_processo_produtivo.collect"]);
    const serviceOrder = await prisma.serviceOrder.findUnique({
      where: { id: params.id },
      include: {
        proposal: {
          select: {
            code: true,
            client: { select: { corporateName: true, tradeName: true } },
            collectionPoints: { include: { collectionPoint: { select: { id: true, name: true, matrix: true } } } },
            tests: { include: { test: true } },
          },
        },
        analyzedBy: { select: { name: true } },
        fieldCollections: { orderBy: [{ pointLabel: "asc" }, { dayIndex: "asc" }] },
        productionProcess: true,
      },
    });
    if (!serviceOrder) throw new ApiError("Ordem de Serviço não encontrada.", 404);

    const contractedTests = serviceOrder.proposal.tests
      .filter((t) => t.test.matrix === serviceOrder.matrix)
      .map((t) => ({ id: t.testId, name: t.nameSnapshot, code: t.codeSnapshot, isSubcontracted: t.test.isSubcontracted }));
    const contractedPoints = serviceOrder.proposal.collectionPoints.map((cp) => cp.collectionPoint).filter((cp) => cp.matrix === serviceOrder.matrix);

    return NextResponse.json({ serviceOrder, contractedTests, contractedPoints });
  } catch (error) {
    return handleApiError(error);
  }
}
