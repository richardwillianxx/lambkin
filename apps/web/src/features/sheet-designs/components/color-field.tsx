/** Cor com o seletor do navegador e o código ao lado. */
export function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 text-sm">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="size-9 shrink-0 cursor-pointer rounded-md border bg-surface p-0.5"
      />
      <span className="flex-1 font-medium">{label}</span>
      <code className="text-xs text-muted-foreground">{value}</code>
    </label>
  );
}
