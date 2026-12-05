import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getResumeData, resumeFileName } from "@/lib/resume";
import { buildResumePdf } from "@/lib/resume-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Generates the signed-in person's resume on demand. There is no id in the
 * path, so the document can never be requested for another account, and the
 * response is never cached or rendered inline.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Não autenticado.", { status: 401 });
  }

  const data = await getResumeData(user.id);
  if (!data) {
    return new NextResponse("Conta não encontrada.", { status: 404 });
  }

  try {
    const bytes = await buildResumePdf(data);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename="${resumeFileName(data.name)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[resume] failed to generate PDF", user.id, error);
    return new NextResponse("Não foi possível gerar o currículo.", { status: 500 });
  }
}
