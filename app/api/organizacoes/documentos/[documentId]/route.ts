import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  documentContentDisposition,
  OrganizationDocumentError,
  readOrganizationDocument,
} from "@/lib/storage/organization-documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ documentId: string }> };

/**
 * Authenticated download of a private organization document.
 *
 * Allowed for the organization owner and platform admins only. Anyone else gets
 * 404, so the document's existence is not confirmed. Bytes are always served as
 * an attachment with `nosniff`.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Não autenticado.", { status: 401 });
  }

  const { documentId } = await params;

  const document = await prisma.organizationDocument.findUnique({
    where: { id: documentId },
    select: {
      name: true,
      storedName: true,
      mimeType: true,
      organization: { select: { ownerId: true } },
    },
  });

  const allowed =
    document &&
    (user.isPlatformAdmin || document.organization.ownerId === user.id);
  if (!document || !allowed) {
    return new NextResponse("Documento não encontrado.", { status: 404 });
  }

  try {
    const bytes = await readOrganizationDocument(document.storedName);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": document.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": documentContentDisposition(document.name),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (!(error instanceof OrganizationDocumentError)) {
      console.error("[organization-documents] failed to read", document.storedName, error);
    }
    return new NextResponse("Documento não encontrado.", { status: 404 });
  }
}
