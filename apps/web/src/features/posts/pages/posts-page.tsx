import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { FeedList } from "@/features/posts/components/feed-list";
import { cn } from "@/lib/utils";

export function PostsPage() {
  const user = useCurrentUser();
  const [tab, setTab] = useState<"all" | "mine">("all");

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Publicações"
        description="Momentos compartilhados pela comunidade."
        actions={
          <Button asChild>
            <Link to="/posts/new">
              <Plus className="size-4" />
              Nova publicação
            </Link>
          </Button>
        }
      />

      <div role="tablist" className="mb-6 inline-flex rounded-xl bg-muted p-1">
        {[
          { value: "all" as const, label: "Todas" },
          { value: "mine" as const, label: "Minhas" },
        ].map((option) => (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={tab === option.value}
            onClick={() => setTab(option.value)}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
              tab === option.value
                ? "bg-surface text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <FeedList key={tab} authorUserId={tab === "mine" ? user.id : undefined} />
    </PageContainer>
  );
}
