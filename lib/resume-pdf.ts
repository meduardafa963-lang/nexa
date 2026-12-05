import "server-only";

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import type { ResumeData } from "@/lib/resume";
import { formatDate } from "@/lib/utils";

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 54;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FOOTER_HEIGHT = 34;

const INK = rgb(0.09, 0.07, 0.16);
const SOFT = rgb(0.33, 0.31, 0.4);
const FAINT = rgb(0.5, 0.48, 0.57);
const ACCENT = rgb(0.314, 0.302, 0.612);
const LINE = rgb(0.87, 0.86, 0.9);

/**
 * Standard PDF fonts use WinAnsi. Map the typographic characters we generate
 * ourselves and drop anything outside Latin-1 so a stray emoji in a title
 * cannot break the download.
 */
function pdfText(value: string): string {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u00b7]/g, "-")
    .replace(/[^\x20-\x7e\xa0-\xff\n]/g, "");
}

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of pdfText(text).split("\n")) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function joinParts(parts: (string | null | undefined)[]): string | null {
  return parts.filter(Boolean).join(" · ") || null;
}

export async function buildResumePdf(data: ResumeData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const pages: PDFPage[] = [];
  let page: PDFPage = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  pages.push(page);
  let y = PAGE_HEIGHT - MARGIN;

  const newPage = () => {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    pages.push(page);
    y = PAGE_HEIGHT - MARGIN;
  };

  const ensure = (space: number) => {
    if (y - space < MARGIN + FOOTER_HEIGHT) newPage();
  };

  const paragraph = (
    text: string,
    options: {
      font?: PDFFont;
      size?: number;
      color?: ReturnType<typeof rgb>;
      lineHeight?: number;
      width?: number;
      x?: number;
      gapAfter?: number;
    } = {},
  ) => {
    const font = options.font ?? regular;
    const size = options.size ?? 10;
    const color = options.color ?? SOFT;
    const lineHeight = options.lineHeight ?? size * 1.45;
    const width = options.width ?? CONTENT_WIDTH;
    const x = options.x ?? MARGIN;
    for (const line of wrapText(text, font, size, width)) {
      ensure(lineHeight);
      if (line) page.drawText(line, { x, y: y - size, size, font, color });
      y -= lineHeight;
    }
    if (options.gapAfter) y -= options.gapAfter;
  };

  const headingRow = (
    title: string,
    meta: string | null,
    options: { size?: number; gapAfter?: number } = {},
  ) => {
    const size = options.size ?? 10.5;
    const lineHeight = size * 1.4;
    ensure(lineHeight);
    const cleanTitle = pdfText(title);
    const cleanMeta = meta ? pdfText(meta) : null;
    const metaWidth = cleanMeta ? regular.widthOfTextAtSize(cleanMeta, 8.5) : 0;
    const titleWidth = Math.min(
      bold.widthOfTextAtSize(cleanTitle, size),
      CONTENT_WIDTH - metaWidth - (cleanMeta ? 14 : 0),
    );
    let shownTitle = cleanTitle;
    if (bold.widthOfTextAtSize(shownTitle, size) > titleWidth) {
      while (shownTitle.length > 1 && bold.widthOfTextAtSize(`${shownTitle}...`, size) > titleWidth) {
        shownTitle = shownTitle.slice(0, -1);
      }
      shownTitle = `${shownTitle.trimEnd()}...`;
    }
    page.drawText(shownTitle, { x: MARGIN, y: y - size, size, font: bold, color: INK });
    if (cleanMeta) {
      page.drawText(cleanMeta, {
        x: PAGE_WIDTH - MARGIN - metaWidth,
        y: y - 8.5,
        size: 8.5,
        font: regular,
        color: FAINT,
      });
    }
    y -= lineHeight;
    if (options.gapAfter) y -= options.gapAfter;
  };

  const sectionTitle = (title: string) => {
    ensure(56);
    y -= 16;
    page.drawText(pdfText(title).toUpperCase(), {
      x: MARGIN,
      y: y - 9,
      size: 9,
      font: bold,
      color: ACCENT,
    });
    y -= 15;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.7,
      color: LINE,
    });
    y -= 14;
  };

  // Header ------------------------------------------------------------------
  page.drawRectangle({
    x: MARGIN,
    y: y - 2,
    width: 32,
    height: 2.5,
    color: ACCENT,
  });
  y -= 20;

  for (const line of wrapText(data.name, bold, 24, CONTENT_WIDTH)) {
    page.drawText(line, { x: MARGIN, y: y - 24, size: 24, font: bold, color: INK });
    y -= 29;
  }

  if (data.headline) {
    paragraph(data.headline, { size: 11.5, lineHeight: 15, color: SOFT, gapAfter: 4 });
  }

  if (data.settings.includeContact) {
    const contact = joinParts([data.email, data.location]);
    if (contact) paragraph(contact, { size: 9, lineHeight: 13, color: FAINT });
  }

  // Objetivo ----------------------------------------------------------------
  if (data.summary) {
    sectionTitle("Objetivo");
    paragraph(data.summary, { size: 10, lineHeight: 15 });
  }

  // Formação ----------------------------------------------------------------
  if (data.education) {
    sectionTitle("Formação");
    headingRow(data.education.title, data.education.meta, { gapAfter: 2 });
  }

  // Competências ------------------------------------------------------------
  if (data.settings.includeSkills && data.skillGroups.length > 0) {
    sectionTitle("Competências");
    for (const group of data.skillGroups) {
      ensure(28);
      paragraph(group.area, {
        size: 9,
        font: bold,
        color: SOFT,
        lineHeight: 14,
      });
      const items = group.items
        .map((item) => `${item.label} (${item.levelLabel.toLowerCase()}${item.validated ? ", validada" : ""})`)
        .join(" · ");
      paragraph(items, { size: 9.5, lineHeight: 14, gapAfter: 4 });
    }
  }

  // Portfólio ---------------------------------------------------------------
  if (data.settings.includePortfolio && data.portfolio.length > 0) {
    sectionTitle("Portfólio");
    for (const item of data.portfolio) {
      ensure(38);
      headingRow(item.title, null, { gapAfter: 1 });
      if (item.meta) {
        paragraph(item.meta, { size: 9, lineHeight: 13, color: FAINT });
      }
      if (item.description) {
        paragraph(item.description, { size: 9.5, lineHeight: 14, color: SOFT });
      }
      y -= 7;
    }
  }

  // Projetos ----------------------------------------------------------------
  if (data.settings.includeProjects && data.projects.length > 0) {
    sectionTitle("Projetos");
    for (const project of data.projects) {
      ensure(38);
      headingRow(project.title, null, { gapAfter: 1 });
      if (project.meta) {
        paragraph(project.meta, { size: 9, lineHeight: 13, color: FAINT });
      }
      if (project.description) {
        paragraph(project.description, { size: 9.5, lineHeight: 14, color: SOFT });
      }
      y -= 7;
    }
  }

  // Footer ------------------------------------------------------------------
  const generated = `Currículo gerado na NEXA em ${formatDate(data.generatedAt)}.`;
  pages.forEach((current, index) => {
    current.drawLine({
      start: { x: MARGIN, y: 40 },
      end: { x: PAGE_WIDTH - MARGIN, y: 40 },
      thickness: 0.5,
      color: LINE,
    });
    current.drawText(pdfText(generated), {
      x: MARGIN,
      y: 29,
      size: 7.5,
      font: regular,
      color: FAINT,
    });
    const label = `${index + 1}/${pages.length}`;
    current.drawText(label, {
      x: PAGE_WIDTH - MARGIN - regular.widthOfTextAtSize(label, 7.5),
      y: 29,
      size: 7.5,
      font: regular,
      color: FAINT,
    });
  });

  doc.setTitle(`Currículo — ${data.name}`);
  doc.setAuthor(data.name);
  doc.setCreator("NEXA");
  doc.setProducer("NEXA");
  doc.setSubject("Currículo gerado a partir do perfil NEXA");

  return doc.save();
}
