import type { PostPreview } from "@/features/posts/types/post";

export const mockPosts: PostPreview[] = [
  {
    id: 1,
    author: {
      name: "Congregação do Planalto",
      initials: "CP",
      congregation: "Congregação do Planalto",
    },
    publishedAt: "Hoje, 18:40",
    content:
      "Alguns registros do nosso encontro deste final de semana. Foi muito especial estarmos juntos.",
    reactions: 24,
    comments: 6,
    media: [
      {
        id: 1,
        type: "image",
      },
    ],
  },
  {
    id: 2,
    author: {
      name: "Gabriel Alves",
      initials: "GA",
      congregation: "Congregação do Planalto",
    },
    publishedAt: "Ontem, 09:12",
    content:
      "Muito grato pela recitação deste domingo. Foi edificante para todos nós.",
    reactions: 12,
    comments: 2,
    media: [],
  },
  {
    id: 3,
    author: {
      name: "Marina Costa",
      initials: "MC",
      congregation: "Congregação do Planalto",
    },
    publishedAt: "30 de agosto, 20:15",
    content:
      "Um pequeno registro de um momento muito especial da nossa congregação.",
    reactions: 31,
    comments: 4,
    media: [
      {
        id: 2,
        type: "image",
      },
      {
        id: 3,
        type: "image",
      },
    ],
  },
];
