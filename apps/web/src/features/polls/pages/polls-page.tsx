import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useCurrentUser } from "@/app/providers/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { ListSkeleton, QueryError } from "@/components/shared/query-states";
import { Button } from "@/components/ui/button";
import { usePolls } from "@/features/polls/api";
import { PollCard } from "@/features/polls/components/poll-card";
import { canPostForCongregation } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const tabs = [
  { status: "open" as const, label: "Abertas" },
  { status: "closed" as const, label: "Encerradas" },
];

export function PollsPage() {
  const user = useCurrentUser();
  const [status, setStatus] = useState<"open" | "closed">("open");
  const polls = usePolls(status);

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Enquetes"
        description="Ajude a decidir as coisas da congregação. Os votos são anônimos."
        actions={
          canPostForCongregation(user) && (
            <Button asChild>
              <Link to="/polls/new">
                <Plus className="size-4" />
                Nova enquete
              </Link>
            </Button>
          )
        }
      />

      <div className="mb-5 flex gap-2" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.status}
            type="button"
            role="tab"
            aria-selected={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={cn(
              "h-8 rounded-lg px-3 text-sm font-medium transition-colors",
              status === tab.status
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-muted",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {polls.isPending ? (
        <ListSkeleton />
      ) : polls.isError ? (
        <QueryError error={polls.error} onRetry={() => polls.refetch()} />
      ) : polls.data.length === 0 ? (
        <EmptyState
          title={
            status === "open"
              ? "Nenhuma enquete aberta"
              : "Nenhuma enquete encerrada"
          }
          description={
            status === "open"
              ? "Quando o Ministério ou o Auxiliar criar uma enquete, ela aparece aqui."
              : "As enquetes encerradas ficam guardadas aqui com o resultado."
          }
        />
      ) : (
        <div className="space-y-4">
          {polls.data.map((poll) => (
            // key inclui o estado do voto para o cartão reiniciar após votar
            <PollCard
              key={`${poll.id}-${poll.myOptionIds.join(",")}`}
              poll={poll}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
