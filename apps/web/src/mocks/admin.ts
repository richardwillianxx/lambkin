export const mockPeople = [
  {
    id: 1,
    name: "Richard Willian",
    initials: "RW",
    congregation: "Congregação do Planalto",
    role: "Membro",
    status: "Ativo",
  },
  {
    id: 2,
    name: "Gabriel Alves",
    initials: "GA",
    congregation: "Congregação do Planalto",
    role: "Auxiliar",
    status: "Ativo",
  },
  {
    id: 3,
    name: "Marina Costa",
    initials: "MC",
    congregation: "Congregação do Planalto",
    role: "Membro",
    status: "Ativo",
  },
  {
    id: 4,
    name: "João Silva",
    initials: "JS",
    congregation: "Congregação do Planalto",
    role: "Responsável",
    status: "Inativo",
  },
];

export const mockImageAuthorizations = [
  {
    id: 1,
    name: "Marina Costa",
    initials: "MC",
    age: 15,
    congregation: "Congregação do Planalto",
    authorized: true,
    authorizedBy: "Responsável",
    date: "02/09/2026",
  },
  {
    id: 2,
    name: "Pedro Souza",
    initials: "PS",
    age: 10,
    congregation: "Congregação do Planalto",
    authorized: false,
    authorizedBy: null,
    date: null,
  },
  {
    id: 3,
    name: "Lucas Martins",
    initials: "LM",
    age: 17,
    congregation: "Congregação do Planalto",
    authorized: true,
    authorizedBy: "Próprio usuário",
    date: "28/08/2026",
  },
];

export const mockAuditLogs = [
  {
    id: 1,
    user: "Richard Willian",
    action: "POST_CREATE",
    entity: "Publicação",
    date: "Hoje, 18:42",
  },
  {
    id: 2,
    user: "Gabriel Alves",
    action: "RECITATIVE_CREATE",
    entity: "Recitativo",
    date: "Hoje, 16:21",
  },
  {
    id: 3,
    user: "System Admin",
    action: "USER_UPDATE",
    entity: "Usuário",
    date: "Ontem, 20:15",
  },
];

export const mockUsers = [
  {
    id: 1,
    name: "Richard Willian",
    initials: "RW",
    username: "richard",
    role: "Membro",
    status: "Ativo",
  },
  {
    id: 2,
    name: "Gabriel Alves",
    initials: "GA",
    username: "gabriel",
    role: "Auxiliar",
    status: "Ativo",
  },
  {
    id: 3,
    name: "Marina Costa",
    initials: "MC",
    username: "marina",
    role: "Membro",
    status: "Ativo",
  },
];
