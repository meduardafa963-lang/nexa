import { Download, FileText, Trash2 } from "lucide-react";
import Link from "next/link";

import { deleteOrganizationDocumentAction } from "@/app/actions/organization-documents";
import { OrganizationDocumentForm } from "@/components/opportunities/organization-document-form";
import { OrganizationDocumentReviewForm } from "@/components/opportunities/organization-document-review-form";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export type OrganizationDocumentItem = {
  id: string;
  name: string;
  size: number;
  status: string;
  reviewNote: string | null;
  createdAt: Date;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const statusLabel: Record<string, string> = {
  PENDING: "Aguardando conferência",
  APPROVED: "Conferido",
  REJECTED: "Com problema",
};

/**
 * Private verification documents. The owner can upload while the organization
 * is not approved and remove documents that were not reviewed yet; the platform
 * team sees the same list with a decision per document.
 */
export function OrganizationDocuments({
  documents,
  mode,
  canUpload = false,
}: {
  documents: OrganizationDocumentItem[];
  mode: "owner" | "staff";
  canUpload?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="size-4 text-primary" aria-hidden />
          Comprovação documental
        </CardTitle>
        <CardDescription>
          {mode === "owner"
            ? "Documentos privados usados na verificação da organização."
            : "Documentos enviados pela organização, disponíveis apenas para a equipe."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {documents.length === 0 ? (
          <p className="text-[12px] leading-relaxed text-ink-faint">
            {mode === "owner"
              ? "Nenhum documento enviado. Enviar comprovação é opcional, mas ajuda a equipe a confirmar a existência da organização."
              : "A organização não enviou documentos. A decisão pode ser tomada apenas com os dados do cadastro."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {documents.map((document) => (
              <li key={document.id} className="space-y-2 py-2.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/api/organizacoes/documentos/${document.id}`}
                    className="inline-flex min-w-0 items-center gap-1.5 text-[12.5px] font-medium text-ink hover:text-primary"
                  >
                    <Download className="size-3.5 shrink-0 text-ink-faint" aria-hidden />
                    <span className="truncate">{document.name}</span>
                  </Link>
                  <Badge
                    variant={
                      document.status === "APPROVED"
                        ? "success"
                        : document.status === "REJECTED"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {statusLabel[document.status] ?? document.status}
                  </Badge>
                  <span className="text-[11px] text-ink-faint">
                    {formatSize(document.size)} · {formatDate(document.createdAt)}
                  </span>

                  {mode === "owner" && document.status === "PENDING" ? (
                    <ConfirmSubmit
                      action={deleteOrganizationDocumentAction}
                      hidden={{ documentId: document.id }}
                      message="Remover este documento? O arquivo será apagado do armazenamento."
                      className="ml-auto"
                    >
                      <Trash2 className="size-3" aria-hidden />
                      Remover
                    </ConfirmSubmit>
                  ) : null}
                </div>

                {document.reviewNote ? (
                  <p className="text-[11.5px] leading-relaxed text-ink-soft">
                    Observação da equipe: “{document.reviewNote}”
                  </p>
                ) : null}

                {mode === "staff" ? (
                  <OrganizationDocumentReviewForm documentId={document.id} />
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {mode === "owner" && canUpload ? <OrganizationDocumentForm /> : null}
      </CardContent>
    </Card>
  );
}
