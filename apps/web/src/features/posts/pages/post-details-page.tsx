import { ArrowLeft, Edit3, Heart, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MediaViewerDialog } from "@/features/media/components/media-viewer-dialog";
import { mockPostDetail } from "@/mocks/visual-flows";

export function PostDetailsPage() {
  const post = mockPostDetail;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-7 sm:px-6 lg:py-10">
      <Button asChild variant="ghost" className="-ml-3 mb-5 gap-2">
        <Link to="/posts">
          <ArrowLeft className="size-4" />
          Voltar
        </Link>
      </Button>

      <Card>
        <CardContent className="p-0">
          <div className="flex items-center gap-3 p-5">
            <Avatar>
              <AvatarFallback className="bg-primary-soft text-primary">
                {post.initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <p className="text-sm font-semibold">{post.author}</p>

              <p className="text-xs text-muted-foreground">{post.date}</p>
            </div>

            <Button asChild variant="ghost" size="icon">
              <Link to="/posts/1/edit">
                <Edit3 className="size-4" />
              </Link>
            </Button>

            <ConfirmDialog
              title="Excluir publicação?"
              description="A publicação e seus vínculos de mídia serão removidos."
              confirmLabel="Excluir"
              destructive
              trigger={
                <Button variant="ghost" size="icon">
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              }
            />
          </div>

          <p className="px-5 pb-5 text-[15px] leading-6">{post.content}</p>

          <div className="px-5">
            <MediaViewerDialog />
          </div>

          <div className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
            <Heart className="size-4" />
            {post.reactions} reações
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
