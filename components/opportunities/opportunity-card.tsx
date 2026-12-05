import { BadgeCheck, Bookmark, BookmarkCheck, CalendarClock, GraduationCap, MapPin } from "lucide-react";
import Link from "next/link";

import { toggleSaveOpportunityAction } from "@/app/actions/opportunities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  educationLevelsLabel,
  parseEducationLevels,
} from "@/lib/opportunities";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_MODALITY_LABELS,
  type OpportunityCategory,
  type OpportunityModality,
} from "@/lib/constants/opportunities";
import { formatDate } from "@/lib/utils";

export type OpportunityListItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  modality: string;
  location: string | null;
  educationLevels: string;
  minAge: number | null;
  maxAge: number | null;
  deadline: Date;
  status: string;
  organization: { legalName: string; status: string };
};

export function OpportunityCard({
  opportunity,
  saved = false,
  reasons = [],
}: {
  opportunity: OpportunityListItem;
  saved?: boolean;
  reasons?: string[];
}) {
  const levels = parseEducationLevels(opportunity.educationLevels);
  const category = opportunity.category as OpportunityCategory;
  const modality = opportunity.modality as OpportunityModality;

  return (
    <Card>
      <CardContent className="py-4 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">{OPPORTUNITY_CATEGORY_LABELS[category] ?? category}</Badge>
              <Badge variant="neutral">
                {OPPORTUNITY_MODALITY_LABELS[modality] ?? modality}
              </Badge>
              {opportunity.organization.status === "APPROVED" ? (
                <Badge variant="success">
                  <BadgeCheck className="size-3" aria-hidden />
                  Organização verificada
                </Badge>
              ) : null}
            </div>
            <Link
              href={`/oportunidades/${opportunity.id}`}
              className="mt-2 block text-[14.5px] font-semibold text-ink transition-colors hover:text-primary"
            >
              {opportunity.title}
            </Link>
            <p className="text-[11.5px] text-ink-faint">{opportunity.organization.legalName}</p>
            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
              {opportunity.description}
            </p>
          </div>

          <form action={toggleSaveOpportunityAction} className="shrink-0">
            <input type="hidden" name="opportunityId" value={opportunity.id} />
            <Button
              type="submit"
              size="sm"
              variant="ghost"
              aria-label={saved ? "Remover dos salvos" : "Salvar oportunidade"}
              title={saved ? "Remover dos salvos" : "Salvar oportunidade"}
            >
              {saved ? (
                <BookmarkCheck className="size-4 text-primary" aria-hidden />
              ) : (
                <Bookmark className="size-4" aria-hidden />
              )}
            </Button>
          </form>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-ink-faint">
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="size-3.5" aria-hidden />
            Até {formatDate(opportunity.deadline)}
          </span>
          <span className="inline-flex items-center gap-1">
            <GraduationCap className="size-3.5" aria-hidden />
            {educationLevelsLabel(levels)}
          </span>
          {opportunity.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {opportunity.location}
            </span>
          ) : null}
          {opportunity.minAge !== null || opportunity.maxAge !== null ? (
            <span>
              {opportunity.minAge ?? "—"} a {opportunity.maxAge ?? "—"} anos
            </span>
          ) : null}
        </div>

        {reasons.length > 0 ? (
          <p className="mt-2 rounded-[0.5rem] bg-surface-muted/70 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-ink-soft">
            Fora do seu perfil: {reasons[0]}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
