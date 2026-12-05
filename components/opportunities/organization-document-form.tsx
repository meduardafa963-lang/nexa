"use client";

import { FileUp, ShieldAlert } from "lucide-react";
import { useActionState } from "react";

import { uploadOrganizationDocumentAction } from "@/app/actions/organization-documents";
import { Alert } from "@/components/ui/alert";
import { controlClass } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

/**
 * Organization document upload. The file is stored privately and is only used
 * to support the verification review. There is no malware scan at this stage,
 * and the text below says so.
 */
export function OrganizationDocumentForm() {
  const [state, formAction] = useActionState(
    uploadOrganizationDocumentAction,
    emptyActionState,
  );

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="organization-document" className="text-[13px] font-medium text-ink">
          Documento comprobatório
        </label>
        <input
          id="organization-document"
          name="document"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          required
          className={`${controlClass} cursor-pointer file:mr-3 file:rounded-md file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-primary`}
        />
        <p className="text-[11.5px] leading-relaxed text-ink-faint">
          PDF, PNG ou JPG, até 10 MB. Exemplos: estatuto, ata de fundação ou comprovante de
          inscrição. Máximo de 6 documentos.
        </p>
      </div>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" pendingLabel="Enviando…" className="w-full">
        <FileUp className="size-3.5" aria-hidden />
        Enviar documento
      </SubmitButton>

      <p className="flex gap-1.5 text-[11px] leading-relaxed text-ink-faint">
        <ShieldAlert className="mt-0.5 size-3 shrink-0 text-warning" aria-hidden />
        O arquivo fica privado e só é acessado pela sua conta e pela equipe NEXA. Não há
        varredura de malware nesta etapa; confira a origem do arquivo antes de enviar.
      </p>
    </form>
  );
}
