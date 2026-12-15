import { ArrowDown, ArrowUp, LoaderCircle, Star } from "lucide-react";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { useReorderVideos, useVideos, type Video } from "@/features/videos/api";
import { AudienceChip } from "@/features/videos/components/video-card";
import { VideoThumbnail } from "@/features/videos/components/video-thumbnail";
import { canPostForCongregation } from "@/lib/permissions";

/** Limite da tela de organizar (a API aceita até 100 por página). */
const ORGANIZE_LIMIT = 100;

export function OrganizeVideosPage() {
  const user = useCurrentUser();
  const videos = useVideos({ tab: "all", page: 1, limit: ORGANIZE_LIMIT });

  if (!canPostForCongregation(user)) return <Navigate to="/videos" replace />;

  return (
    <PageContainer size="narrow">
      <PageHeader
        backTo="/videos"
        backLabel="Vídeos"
        title="Organizar vídeos"
        description="Use as setas para escolher a ordem. Os destaques sempre aparecem primeiro."
      />
      {videos.isPending ? (
        <ListSkeleton />
      ) : videos.isError ? (
        <QueryError error={videos.error} onRetry={() => videos.refetch()} />
      ) : videos.data.items.length === 0 ? (
        <EmptyState
          title="Nenhum vídeo para organizar"
          description="Cadastre vídeos primeiro em “Novo vídeo”."
        />
      ) : (
        <OrganizeList
          initial={videos.data.items}
          truncated={videos.data.total > videos.data.items.length}
        />
      )}
    </PageContainer>
  );
}

function OrganizeList({
  initial,
  truncated,
}: {
  initial: Video[];
  truncated: boolean;
}) {
  const navigate = useNavigate();
  const reorder = useReorderVideos();
  const [featured, setFeatured] = useState(initial.filter((v) => v.featured));
  const [others, setOthers] = useState(initial.filter((v) => !v.featured));

  function save() {
    reorder.mutate(
      [...featured, ...others].map((video) => video.id),
      {
        onSuccess: () => {
          toast.success("Ordem salva.");
          navigate("/videos");
        },
      },
    );
  }

  return (
    <div className="space-y-6">
      {truncated && (
        <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          Aparecem os {ORGANIZE_LIMIT} primeiros vídeos. Os demais ficam depois
          deles.
        </p>
      )}
      {featured.length > 0 && (
        <Section title="Destaques" items={featured} onChange={setFeatured} />
      )}
      {others.length > 0 && (
        <Section
          title={featured.length > 0 ? "Demais vídeos" : "Vídeos"}
          items={others}
          onChange={setOthers}
        />
      )}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => navigate("/videos")}>
          Cancelar
        </Button>
        <Button onClick={save} disabled={reorder.isPending}>
          {reorder.isPending && (
            <LoaderCircle className="size-4 animate-spin" />
          )}
          Salvar ordem
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  items,
  onChange,
}: {
  title: string;
  items: Video[];
  onChange: (items: Video[]) => void;
}) {
  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
        {title}
      </h2>
      <ol className="divide-y rounded-xl border bg-surface">
        {items.map((video, index) => (
          <li key={video.id} className="flex items-center gap-3 p-2">
            <span className="w-6 text-center text-sm text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <VideoThumbnail
              src={video.thumbnailUrl}
              className="aspect-video w-24 shrink-0 rounded-md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {video.featured && (
                  <Star className="mr-1 inline size-3.5 fill-amber-400 text-amber-500" />
                )}
                {video.title}
              </p>
              <div className="mt-1">
                <AudienceChip audience={video.audience} />
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Subir ${video.title}`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <ArrowUp className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Descer ${video.title}`}
              disabled={index === items.length - 1}
              onClick={() => move(index, 1)}
            >
              <ArrowDown className="size-4" />
            </Button>
          </li>
        ))}
      </ol>
    </section>
  );
}
