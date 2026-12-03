"use client";

import * as React from "react";
import { Check, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchSelectOption { value: string; label: string }

/** Remove acentos e caixa: "Herói" casa com "heroi". */
function normaliza(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Campo com busca: o usuário digita parte do título (ou do código) e a lista filtra na hora.
 * A lista fica no fluxo da página (sem popover flutuante), então funciona dentro de diálogos e no celular.
 */
export function SearchSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Digite para buscar…",
  emptyText = "Nenhum resultado.",
}: {
  id?: string;
  options: SearchSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
}) {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);

  const indexed = React.useMemo(() => options.map((o) => ({ o, n: normaliza(o.label) })), [options]);

  const filtered = React.useMemo(() => {
    const termos = normaliza(query).split(/\s+/).filter(Boolean);
    if (!termos.length) return options;
    return indexed.filter(({ n }) => termos.every((t) => n.includes(t))).map(({ o }) => o);
  }, [indexed, options, query]);

  React.useEffect(() => { setActive(0); }, [query]);

  React.useEffect(() => {
    if (!open) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function pick(o: SearchSelectOption) {
    onChange(o.value);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      if (open && filtered[active]) {
        e.preventDefault();
        pick(filtered[active]);
      }
    } else if (e.key === "Escape" && open) {
      e.stopPropagation(); // não fecha o diálogo, só a lista
      setOpen(false);
    }
  }

  // Item já escolhido: mostra o rótulo com botão para trocar.
  if (selected && !open) {
    return (
      <div className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-sm">
        <span className="truncate">{selected.label}</span>
        <button
          type="button"
          aria-label="Trocar seleção"
          className="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={() => { onChange(""); setOpen(true); }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={id ? `${id}-list` : undefined}
          autoComplete="off"
          value={query}
          placeholder={placeholder}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground/70"
        />
      </div>
      {open && (
        <ul
          ref={listRef}
          id={id ? `${id}-list` : undefined}
          role="listbox"
          className="max-h-56 overflow-y-auto rounded-md border border-input bg-card py-1 text-sm shadow-sm"
        >
          {filtered.length === 0 && <li className="px-3 py-2 text-muted-foreground">{emptyText}</li>}
          {filtered.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onMouseDown={(e) => e.preventDefault()} // mantém o foco no campo
              onClick={() => pick(o)}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 px-3 py-2",
                i === active && "bg-muted"
              )}
            >
              <span className="truncate">{o.label}</span>
              {o.value === value && <Check className="h-4 w-4 shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
