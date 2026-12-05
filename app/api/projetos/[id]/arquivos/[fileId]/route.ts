import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  contentDisposition,
  readProjectFile,
  ProjectFileError,
} from "@/lib/storage/project-files";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; fileId: string }> };

/**
 * Authenticated download for private project attachments.
 *
 * A non-participant gets 404 rather than 403: the file must not even be
 * confirmed to exist. Bytes are always served as an attachment with
 * `nosniff`, never rendered inline.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Não autenticado.", { status: 401 });
  }

  const { id: projectId, fileId } = await params;

  const file = await prisma.projectFile.findUnique({
    where: { id: fileId },
    select: {
      projectId: true,
      name: true,
      storedName: true,
      mimeType: true,
      size: true,
    },
  });

  if (!file || file.projectId !== projectId) {
    return new NextResponse("Arquivo não encontrado.", { status: 404 });
  }

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: user.id } },
    select: { id: true },
  });
  if (!member) {
    return new NextResponse("Arquivo não encontrado.", { status: 404 });
  }

  try {
    const bytes = await readProjectFile(file.storedName);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": contentDisposition(file.name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (!(error instanceof ProjectFileError)) {
      console.error("[projects] failed to read file", file.storedName, error);
    }
    return new NextResponse("Arquivo não encontrado.", { status: 404 });
  }
}
