import { LoaderCircle, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import { useCurrentUser } from "@/app/providers/use-auth";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { DetailSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateVideo,
  useLookupVideo,
  useUpdateVideo,
  useVideo,
  type Video,
  type VideoLookup,
} from "@/features/videos/api";
import { VideoFields } from "@/features/videos/components/video-fields";
import { VideoThumbnail } from "@/features/videos/components/video-thumbnail";
import {
  validateVideoFields,
  type VideoFieldsValue,
} from "@/features/videos/video-fields-value";
import { getErrorMessage } from "@/lib/api/client";
import { canPostForCongregation } from "@/lib/permissions";

const EMPTY: VideoFieldsValue = {
  title: "",
  description: "",
  audience: "ALL",
  categoryIds: [],
  featured: false,
};

function Preview({
  thumbnailUrl,
  title,
  channelName,
}: {
  thumbnailUrl: string;
  title: string | null;
  channelName: string | null;
}) {
  return (
    <div className="flex gap-4 rounded-xl border bg-muted/40 p-3">
      <VideoThumbnail
        src={thumbnailUrl}
        className="aspect-video w-36 shrink-0 rounded-lg"
      />
      <div className="min-w-0 self-center">
        <p className="line-clamp-2 text-sm font-semibold">
          {title ?? "Vídeo encontrado"}
        </p>
        {channelName && (
          <p className="mt-1 text-xs text-muted-foreground">{channelName}</p>
        )}
      </div>
    </div>
  );
}

export function NewVideoPage() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const lookup = useLookupVideo();
  const create = useCreateVideo();
  const [url, setUrl] = useState("");
  const [found, setFound] = useState<VideoLookup | null>(null);
  const [fields, setFields] = useState<VideoFieldsValue>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  if (!canPostForCongregation(user)) return <Navigate to="/videos" replace />;

  function search(link = url) {
    if (!link.trim()) return;
    setError(null);
    lookup.mutate(link.trim(), {
      onSuccess: (result) => {
        setFound(result);
        setFields((current) => ({
          ...current,
          title: result.title ?? current.title,
        }));
      },
      onError: () => setFound(null),
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!found) return setError("Cole o link e toque em “Buscar”.");
    const problem = validateVideoFields(fields, !found.found);
    if (problem) return setError(problem);
    setError(null);

    create.mutate(
      {
        url: found.watchUrl,
        title: fields.title.trim() || null,
        description: fields.description.trim() || null,
        audience: fields.audience,
        categoryIds: fields.categoryIds,
        featured: fields.featured,
      },
      {
        onSuccess: () => {
          toast.success("Vídeo adicionado aos recomendados.");
          navigate("/videos", { replace: true });
        },
      },
    );
  }

  return (
    <PageContainer size="narrow">
      <PageHeader backTo="/videos" backLabel="Vídeos" title="Novo vídeo" />

      <form onSubmit={submit} noValidate className="space-y-5">
        <FormSection
          title="Link do YouTube"
          description="Abra o vídeo no YouTube, toque em Compartilhar e copie o link."
        >
          <div className="space-y-4">
            <FormField
              label="Link"
              htmlFor="video-url"
              required
              error={lookup.isError ? getErrorMessage(lookup.error) : undefined}
            >
              <div className="flex gap-2">
                <Input
                  id="video-url"
                  inputMode="url"
                  placeholder="https://youtu.be/..."
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value);
                    setFound(null);
                  }}
                  onPaste={(event) =>
                    search(event.clipboardData.getData("text"))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      search();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => search()}
                  disabled={!url.trim() || lookup.isPending}
                >
                  {lookup.isPending ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <Search className="size-4" />
                  )}
                  Buscar
                </Button>
              </div>
            </FormField>
            {found && (
              <Preview
                thumbnailUrl={found.thumbnailUrl}
                title={found.title}
                channelName={found.channelName}
              />
            )}
          </div>
        </FormSection>

        {found && (
          <VideoFields
            value={fields}
            onChange={(next) => {
              setFields(next);
              setError(null);
            }}
            titleRequired={!found.found}
          />
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={!found || create.isPending}>
            {create.isPending && (
              <LoaderCircle className="size-4 animate-spin" />
            )}
            Salvar vídeo
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}

export function EditVideoPage() {
  const id = Number(useParams().videoId);
  const video = useVideo(id);

  return (
    <PageContainer size="narrow">
      <PageHeader backTo="/videos" backLabel="Vídeos" title="Editar vídeo" />
      {video.isPending ? (
        <DetailSkeleton />
      ) : video.isError ? (
        <QueryError error={video.error} onRetry={() => video.refetch()} />
      ) : !video.data.canManage ? (
        <Navigate to="/videos" replace />
      ) : (
        <EditVideoForm video={video.data} />
      )}
    </PageContainer>
  );
}

function EditVideoForm({ video }: { video: Video }) {
  const navigate = useNavigate();
  const update = useUpdateVideo();
  const [fields, setFields] = useState<VideoFieldsValue>({
    title: video.title,
    description: video.description ?? "",
    audience: video.audience,
    categoryIds: video.categories.map((category) => category.id),
    featured: video.featured,
  });
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validateVideoFields(fields, true);
    if (problem) return setError(problem);
    setError(null);

    update.mutate(
      {
        id: video.id,
        title: fields.title.trim(),
        description: fields.description.trim() || null,
        audience: fields.audience,
        categoryIds: fields.categoryIds,
        featured: fields.featured,
      },
      {
        onSuccess: () => {
          toast.success("Vídeo atualizado.");
          navigate("/videos", { replace: true });
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Preview
        thumbnailUrl={video.thumbnailUrl}
        title={video.title}
        channelName={video.channelName}
      />
      <VideoFields
        value={fields}
        onChange={(next) => {
          setFields(next);
          setError(null);
        }}
        titleRequired
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={update.isPending}>
          {update.isPending && <LoaderCircle className="size-4 animate-spin" />}
          Salvar alterações
        </Button>
      </div>
    </form>
  );
}
