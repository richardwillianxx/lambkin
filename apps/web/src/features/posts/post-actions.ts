import type { Post } from "@/lib/api/types";

/** Quem vê o menu "...": autor/admin, quem pode fixar ou quem pode denunciar. */
export function hasPostActions(post: Post, viewerId: number | undefined) {
  return post.canManage || post.canPin || viewerId !== post.author_user_id;
}
