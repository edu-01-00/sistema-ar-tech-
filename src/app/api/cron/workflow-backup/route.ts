import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runBackup } from "@/lib/services/backup-service";

// Executada pelo Vercel Cron (ver vercel.json) duas vezes ao dia (12:00 e
// 16:00 UTC-3). Protegida pelo header padrão do Vercel Cron
// (Authorization: Bearer $CRON_SECRET) — nunca exposta sem autenticação.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const policy = await prisma.backupPolicy.findFirst();
  if (policy && !policy.enabled) {
    return NextResponse.json({ skipped: true, reason: "Política de backup desativada." });
  }

  const hourUtc = new Date().getUTCHours();
  // 12:00 e 16:00 no horário de Brasília (UTC-3) equivalem a 15h e 19h UTC.
  const shift = hourUtc < 17 ? "AUTOMATICO_12H" : "AUTOMATICO_16H";
  const log = await runBackup(shift, null);
  return NextResponse.json({ log });
}
