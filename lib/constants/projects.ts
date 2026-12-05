/** Project vocabulary. Stored as strings, validated by Zod on write. */
export const PROJECT_STATUSES = ["OPEN", "IN_PROGRESS", "COMPLETED"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  OPEN: "Aberto",
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluído",
};

export const PROJECT_MEMBER_ROLES = ["OWNER", "MEMBER"] as const;
export type ProjectMemberRole = (typeof PROJECT_MEMBER_ROLES)[number];

export const PROJECT_MEMBER_ROLE_LABELS: Record<ProjectMemberRole, string> = {
  OWNER: "Criador",
  MEMBER: "Participante",
};

/** Private attachments: limits shared by the form, the action and storage. */
export const PROJECT_FILE_MAX_BYTES = 10 * 1024 * 1024;
export const PROJECT_FILE_MAX_PER_PROJECT = 25;

/** Extension → content type. The extension is the only trusted signal. */
export const PROJECT_FILE_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".odt": "application/vnd.oasis.opendocument.text",
  ".ods": "application/vnd.oasis.opendocument.spreadsheet",
  ".zip": "application/zip",
};

export const PROJECT_FILE_ACCEPT = Object.keys(PROJECT_FILE_TYPES).join(",");
export const PROJECT_FILE_FORMATS = Object.keys(PROJECT_FILE_TYPES)
  .map((extension) => extension.slice(1).toUpperCase())
  .join(", ");
