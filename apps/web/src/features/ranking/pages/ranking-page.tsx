import { useState } from "react";
import { Link } from "react-router-dom";
import { Crown } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const ranking = [
  ["4", "Gabriel", "GA", "820"],
  ["5", "Richard", "RW", "860"],
  ["6", "Marina", "MC", "790"],
  ["7", "João", "JS", "760"],
];

export function RankingPage() {
  const [tab, setTab] = useState("Geral");
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:px-8 lg:py-10">
      <header>
        <p className="text-sm font-medium text-primary">Desempenho</p>
        <h1 className="mt-1 text-3xl font-semibold">Ranking</h1>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/achievement">Ver minha conquista</Link>
        </Button>
      </header>

      <div className="mt-6 flex gap-2">
        {["Geral", "Minha congregação"].map((label) => (
          <Button
            key={label}
            size="sm"
            variant={tab === label ? "default" : "ghost"}
            aria-pressed={tab === label}
            onClick={() => setTab(label)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-3 items-end gap-3 text-center">
        <Podium name="Ana" initials="AN" points="910" position={2} />
        <Podium name="Marcos" initials="MA" points="980" position={1} />
        <Podium name="Lucas" initials="LU" points="870" position={3} />
      </div>

      <Card className="mt-10 border-border/80 shadow-[var(--shadow-card)]">
        <CardContent className="divide-y p-0">
          {ranking.map(([position, name, initials, points]) => {
            const current = name === "Richard";

            return (
              <div
                key={position}
                className={`flex items-center gap-4 px-5 py-4 ${
                  current ? "bg-primary-soft" : ""
                }`}
              >
                <span className="w-6 text-sm font-semibold text-muted-foreground">
                  {position}
                </span>

                <Avatar>
                  <AvatarFallback className="bg-brand-200 text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <span className="flex-1 font-medium">
                  {name}
                  {current && " (você)"}
                </span>

                <span className="font-semibold text-primary">{points} pts</span>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function Podium({
  name,
  initials,
  points,
  position,
}: {
  name: string;
  initials: string;
  points: string;
  position: number;
}) {
  const first = position === 1;

  return (
    <div className={`flex flex-col items-center ${first ? "pb-8" : ""}`}>
      {first && <Crown className="mb-2 size-6 text-primary" />}

      <Avatar className={first ? "size-16" : "size-12"}>
        <AvatarFallback className="bg-brand-400 font-semibold text-white">
          {initials}
        </AvatarFallback>
      </Avatar>

      <p className="mt-3 font-semibold">{name}</p>
      <p className="text-sm text-muted-foreground">{points} pts</p>

      <div
        className={`mt-4 w-full rounded-t-2xl bg-brand-200 ${
          first ? "h-24" : position === 2 ? "h-16" : "h-12"
        }`}
      />
    </div>
  );
}
