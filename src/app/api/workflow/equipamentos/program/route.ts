import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission, handleApiError } from "@/lib/api-helpers";

// Programa de Calibração: não exige novo cadastro — puxa automaticamente
// todos os equipamentos e cruza com a última calibração registrada
// (Item 6.4.6).
export async function GET() {
  try {
    await requirePermission("workflow_equipamentos.view");
    const equipments = await prisma.equipment.findMany({
      include: { calibrations: { orderBy: { calibrationDate: "desc" }, take: 1 } },
      orderBy: { code: "asc" },
    });

    const program = equipments.map((e) => ({
      id: e.id,
      code: e.code,
      name: e.name,
      location: e.location,
      lastCalibrationAt: e.calibrations[0]?.calibrationDate ?? null,
      nextCalibrationAt: e.nextCalibrationAt,
      status: e.status,
    }));

    return NextResponse.json({ program });
  } catch (error) {
    return handleApiError(error);
  }
}
