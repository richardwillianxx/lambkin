import { useState } from "react";
import { ImagePlus, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PostCard } from "@/features/posts/components/post-card";
import { mockPosts } from "@/mocks/posts";

export function PostsPage() {
  const [search, setSearch] = useState("");
  const [mediaOnly, setMediaOnly] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">Comunidade</p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Publicações
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Acompanhe e compartilhe momentos da sua congregação.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link to="/posts/new">
            <Plus className="size-4" />
            Nova publicação
          </Link>
        </Button>
      </header>

      <div className="mb-7 flex gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar publicações..."
            className="h-11 bg-white pl-10"
          />
        </div>

        <Button
          variant={mediaOnly ? "secondary" : "outline"}
          size="icon"
          className="size-11 bg-white"
          aria-label="Filtrar por mídia"
          aria-pressed={mediaOnly}
          onClick={() => setMediaOnly(!mediaOnly)}
        >
          <ImagePlus className="size-[18px]" />
        </Button>
      </div>

      <div className="space-y-5">
        {mockPosts
          .filter((item) => !mediaOnly || item.media.length > 0)
          .filter((item) =>
            [item.content, item.author.name]
              .join(" ")
              .toLocaleLowerCase("pt-BR")
              .includes(search.toLocaleLowerCase("pt-BR")),
          )
          .map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
      </div>
    </div>
  );
}
