export type PostMediaType = "image" | "video";

export type PostMediaPreview = {
  id: number;
  type: PostMediaType;
};

export type PostPreview = {
  id: number;
  author: {
    name: string;
    initials: string;
    congregation?: string;
  };
  publishedAt: string;
  content: string;
  reactions: number;
  comments: number;
  media: PostMediaPreview[];
};
