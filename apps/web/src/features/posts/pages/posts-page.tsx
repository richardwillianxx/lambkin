import { Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { FeedList } from "@/features/posts/components/feed-list";

/** Todas as publicações. As suas ficam no seu perfil. */
export function PostsPage() {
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
      <FeedList />
    </PageContainer>
  );
}
