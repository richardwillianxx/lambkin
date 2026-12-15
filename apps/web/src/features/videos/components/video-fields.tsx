import { Plus, Star } from "lucide-react";
import { useState } from "react";

import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateVideoCategory,
  useVideoCategories,
  type VideoAudience,
} from "@/features/videos/api";
import { audienceHints, audienceLabels } from "@/features/videos/labels";
import type { VideoFieldsValue } from "@/features/videos/video-fields-value";
import { cn } from "@/lib/utils";

const AUDIENCES: VideoAudience[] = ["CHILDREN", "YOUTH", "ALL"];

/** Campos comuns de cadastro e edição de vídeo. */
export function VideoFields({
  value,
  onChange,
  titleRequired,
}: {
  value: VideoFieldsValue;
  onChange: (next: VideoFieldsValue) => void;
  titleRequired: boolean;
}) {
  const categories = useVideoCategories();
  const createCategory = useCreateVideoCategory();
  const [newCategory, setNewCategory] = useState("");

  const set = <K extends keyof VideoFieldsValue>(
    key: K,
    next: VideoFieldsValue[K],
  ) => onChange({ ...value, [key]: next });

  function toggleCategory(id: number) {
    set(
      "categoryIds",
      value.categoryIds.includes(id)
        ? value.categoryIds.filter((item) => item !== id)
        : [...value.categoryIds, id],
    );
  }

  function addCategory() {
    const name = newCategory.trim();
    if (!name) return;
    createCategory.mutate(name, {
      onSuccess: (category) => {
        setNewCategory("");
        onChange({
          ...value,
          categoryIds: [...value.categoryIds, category.id],
        });
      },
    });
  }

  return (
    <>
      <FormSection title="Sobre o vídeo">
        <div className="space-y-5">
          <FormField
            label="Título"
            htmlFor="video-title"
            required={titleRequired}
            hint={
              titleRequired
                ? "O YouTube não respondeu. Escreva o título do vídeo."
                : "Veio do YouTube. Pode ajustar."
            }
          >
            <Input
              id="video-title"
              maxLength={200}
              value={value.title}
              onChange={(event) => set("title", event.target.value)}
            />
          </FormField>
          <FormField
            label="Descrição"
            htmlFor="video-description"
            hint="Opcional. Ex.: para que idade, o que conversar depois."
          >
            <Textarea
              id="video-description"
              rows={3}
              maxLength={500}
              value={value.description}
              onChange={(event) => set("description", event.target.value)}
            />
          </FormField>
        </div>
      </FormSection>

      <FormSection title="Para quem é">
        <div
          role="radiogroup"
          aria-label="Público"
          className="grid gap-3 sm:grid-cols-3"
        >
          {AUDIENCES.map((audience) => (
            <button
              key={audience}
              type="button"
              role="radio"
              aria-checked={value.audience === audience}
              onClick={() => set("audience", audience)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                value.audience === audience
                  ? "border-primary bg-primary-soft"
                  : "border-border bg-surface hover:bg-muted",
              )}
            >
              <span
                className={cn(
                  "block text-sm font-semibold",
                  value.audience === audience && "text-primary",
                )}
              >
                {audienceLabels[audience]}
              </span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {audienceHints[audience]}
              </span>
            </button>
          ))}
        </div>
      </FormSection>

      <FormSection
        title="Categorias"
        description="Escolha uma ou mais. Elas viram filtros na tela de vídeos."
      >
        <div className="space-y-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Categorias"
          >
            {categories.data?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhuma categoria ainda. Crie a primeira abaixo.
              </p>
            )}
            {categories.data?.map((category) => {
              const selected = value.categoryIds.includes(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleCategory(category.id)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-sm transition-colors",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface hover:bg-muted",
                  )}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <Input
              aria-label="Nova categoria"
              placeholder="Nova categoria (ex.: Histórias bíblicas)"
              maxLength={60}
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCategory();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={addCategory}
              disabled={!newCategory.trim() || createCategory.isPending}
            >
              <Plus className="size-4" />
              Criar
            </Button>
          </div>
        </div>
      </FormSection>

      <label className="flex items-center gap-2 rounded-xl border bg-surface p-4 text-sm">
        <input
          type="checkbox"
          checked={value.featured}
          onChange={(event) => set("featured", event.target.checked)}
          className="size-4 accent-[var(--primary)]"
        />
        <Star className="size-4 text-amber-500" />
        Destacar no topo da lista
      </label>
    </>
  );
}
