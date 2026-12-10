import { toast } from "sonner";
import { Share2, Trophy } from "lucide-react";
import { Link } from "react-router-dom";

import { LambkinState } from "@/components/shared/lambkin-state";
import { Button } from "@/components/ui/button";

export function AchievementPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <LambkinState
        variant="achievement"
        eyebrow="Nova conquista"
        title="Você entrou no Top 5!"
        description="Seu desempenho nos quizzes colocou você entre os cinco melhores participantes."
        action={
          <Button asChild>
            <Link to="/ranking">
              <Trophy className="size-4" />
              Ver ranking
            </Link>
          </Button>
        }
        secondaryAction={
          <Button
            onClick={() =>
              toast.success(
                "Compartilhamento da conquista simulado (simulação).",
              )
            }
            variant="outline"
          >
            <Share2 className="size-4" />
            Compartilhar
          </Button>
        }
      />
    </div>
  );
}
