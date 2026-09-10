export const mockPersonDetail = {
  id: 1,
  name: "Richard Willian",
  preferredName: "Richard",
  initials: "RW",
  birthDate: "01/01/2000",
  congregation: "Congregação do Planalto",
  email: "richard@exemplo.com",
  whatsapp: "(11) 99999-9999",
  status: "Ativo",
  account: {
    username: "richard",
    role: "Membro",
    status: "Ativo",
  },
  guardians: [
    {
      id: 2,
      name: "Carlos Willian",
      relationship: "Responsável",
    },
  ],
  imageAuthorization: "Autorizado",
};

export const mockPostDetail = {
  id: 1,
  author: "Congregação do Planalto",
  initials: "CP",
  date: "Hoje, 18:40",
  content:
    "Alguns registros do nosso encontro deste final de semana. Foi muito especial estarmos juntos.",
  reactions: 24,
  mediaCount: 3,
};

export const mockQuizDetail = {
  id: 1,
  title: "Conhecimentos Bíblicos",
  description: "Quiz semanal sobre conhecimentos bíblicos.",
  status: "Rascunho",
  questions: 10,
  attempts: 0,
  createdBy: "Gabriel Alves",
};

export const mockQuizResult = [
  {
    question: "Quem construiu a arca?",
    answer: "Noé",
    correctAnswer: "Noé",
    correct: true,
  },
  {
    question: "Quem derrotou Golias?",
    answer: "Davi",
    correctAnswer: "Davi",
    correct: true,
  },
  {
    question: "Quem foi lançado na cova dos leões?",
    answer: "José",
    correctAnswer: "Daniel",
    correct: false,
  },
];

export const mockRecitativeDetail = {
  id: 1,
  person: "João Silva",
  congregation: "Congregação do Planalto",
  group: "Primeiro conjunto",
  passage: "João 3:16",
  date: "08/09/2026",
  assistant: "Carlos",
  gender: "Masculino",
  after: null,
  quantity: null,
  status: "Agendado",
};

export const mockUserDetail = {
  id: 1,
  person: "Richard Willian",
  username: "richard",
  role: "Membro",
  status: "Ativo",
  congregation: "Congregação do Planalto",
  lastAccess: "Hoje, 17:22",
};
