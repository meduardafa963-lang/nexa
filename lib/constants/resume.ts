/** Resume vocabulary shared by the form and the preview. */

export const RESUME_OBJECTIVE_MAX = 600;

export type ResumeSettings = {
  includeContact: boolean;
  includeSkills: boolean;
  includePortfolio: boolean;
  includeProjects: boolean;
};

export const RESUME_DEFAULT_SETTINGS: ResumeSettings = {
  includeContact: true,
  includeSkills: true,
  includePortfolio: true,
  includeProjects: true,
};

export const RESUME_SECTION_OPTIONS: {
  key: keyof ResumeSettings;
  label: string;
  description: string;
}[] = [
  {
    key: "includeContact",
    label: "Contato",
    description: "E-mail da conta e cidade/estado do perfil.",
  },
  {
    key: "includeSkills",
    label: "Competências",
    description: "Passaporte de competências, com nível e validação.",
  },
  {
    key: "includePortfolio",
    label: "Portfólio",
    description: "Cursos, certificados e conquistas registrados.",
  },
  {
    key: "includeProjects",
    label: "Projetos concluídos",
    description: "Projetos colaborativos que já foram concluídos.",
  },
];
