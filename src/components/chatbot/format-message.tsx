"use client";

import { useMemo, useState, type ReactNode } from "react";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

/**
 * Affichage Markdown des réponses du chatbot (react-markdown + remark-gfm) :
 * titres, gras, italique, listes, liens, code, citations, séparateurs,
 * et tableaux interactifs (tri par colonne, en-tête fixe, défilement, nombres alignés à droite).
 * Le HTML brut éventuel dans la réponse n'est PAS interprété (sécurité XSS par défaut).
 */

type Noeud = { type: string; tagName?: string; value?: string; children?: Noeud[] };

function texte(n: Noeud | undefined): string {
  if (!n) return "";
  if (n.type === "text") return n.value ?? "";
  return (n.children ?? []).map(texte).join("");
}

function enfants(n: Noeud | undefined, tag: string): Noeud[] {
  return (n?.children ?? []).filter((c) => c.type === "element" && c.tagName === tag);
}

const DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const MOIS = /^(\d{2})\/(\d{4})$/;

function nombre(v: string): number | null {
  const s = v.replace(/\s|%/g, "").replace(",", ".");
  return s !== "" && /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

function cleDeTri(v: string): number | string {
  const d = DATE.exec(v);
  if (d) return Number(`${d[3]}${d[2]}${d[1]}`);
  const m = MOIS.exec(v);
  if (m) return Number(`${m[2]}${m[1]}`);
  const n = nombre(v);
  return n ?? v.toLocaleLowerCase("fr");
}

function TableauInteractif({ node }: { node?: Noeud }) {
  const { entetes, lignes } = useMemo(() => {
    const thead = enfants(node, "thead")[0];
    const tbody = enfants(node, "tbody")[0];
    const tete = enfants(enfants(thead, "tr")[0], "th").map((c) => texte(c).trim());
    const corps = enfants(tbody, "tr").map((tr) => enfants(tr, "td").map((c) => texte(c).trim()));
    return { entetes: tete, lignes: corps };
  }, [node]);

  const numeriques = useMemo(
    () =>
      entetes.map((_, j) => {
        const vals = lignes.map((l) => l[j] ?? "").filter((v) => v && v !== "—");
        return vals.length > 0 && vals.every((v) => nombre(v) !== null);
      }),
    [entetes, lignes],
  );

  const [tri, setTri] = useState<{ col: number; sens: 1 | -1 } | null>(null);

  const triees = useMemo(() => {
    if (!tri) return lignes;
    return [...lignes].sort((a, b) => {
      const x = cleDeTri(a[tri.col] ?? "");
      const y = cleDeTri(b[tri.col] ?? "");
      if (typeof x === "number" && typeof y === "number") return (x - y) * tri.sens;
      return String(x).localeCompare(String(y), "fr", { numeric: true }) * tri.sens;
    });
  }, [lignes, tri]);

  function trier(col: number) {
    setTri((t) => (t?.col !== col ? { col, sens: numeriques[col] ? -1 : 1 } : t.sens === 1 ? { col, sens: -1 } : null));
  }

  if (entetes.length === 0) return null;

  return (
    <div className="my-2">
      <div className="border-border bg-background max-h-80 overflow-auto rounded-lg border">
        <table className="w-full border-collapse text-xs">
          <thead className="bg-muted sticky top-0 z-10">
            <tr>
              {entetes.map((h, j) => {
                const actif = tri?.col === j;
                const Icone = !actif ? ArrowUpDown : tri.sens === 1 ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={j}
                    scope="col"
                    aria-sort={!actif ? "none" : tri.sens === 1 ? "ascending" : "descending"}
                    className={cn("border-border border-b p-0 font-semibold", numeriques[j] ? "text-end" : "text-start")}
                  >
                    <button
                      type="button"
                      onClick={() => trier(j)}
                      title="Trier"
                      className={cn(
                        "hover:bg-background/60 flex w-full items-center gap-1 px-2 py-1.5 whitespace-nowrap",
                        numeriques[j] && "justify-end",
                      )}
                    >
                      {h}
                      <Icone className={cn("size-3 shrink-0", actif ? "text-primary" : "text-muted-foreground/60")} aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {triees.map((l, i) => (
              <tr key={i} className="border-border even:bg-muted/40 hover:bg-primary/5 border-t first:border-t-0">
                {entetes.map((_, j) => {
                  const v = l[j] ?? "";
                  const long = v.length > 24;
                  return (
                    <td
                      key={j}
                      className={cn(
                        "px-2 py-1.5 align-top",
                        numeriques[j] ? "text-end whitespace-nowrap tabular-nums" : long ? "min-w-[11rem]" : "whitespace-nowrap",
                      )}
                    >
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lignes.length > 2 ? (
        <p className="text-muted-foreground mt-1 text-[11px]">
          {lignes.length} lignes · cliquez sur un titre de colonne pour trier
        </p>
      ) : null}
    </div>
  );
}

function marquerCitations(t: string): string {
  return t.replace(/\[(\d{1,3})\](?!\()/g, "[$1](#cite-$1)");
}

const composants: Components = {
  h1: ({ children }) => <h3 className="mt-3 mb-1.5 text-sm font-semibold first:mt-0">{children}</h3>,
  h2: ({ children }) => <h3 className="mt-3 mb-1.5 text-sm font-semibold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-2.5 mb-1 text-sm font-semibold first:mt-0">{children}</h4>,
  h4: ({ children }) => <h4 className="mt-2 mb-1 text-[13px] font-semibold first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="my-1.5 leading-relaxed first:mt-0 last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  em: ({ children }) => <em className="text-muted-foreground italic">{children}</em>,
  ul: ({ children }) => <ul className="my-1.5 list-disc space-y-0.5 ps-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-1.5 list-decimal space-y-0.5 ps-5">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  hr: () => <hr className="border-border my-3" />,
  blockquote: ({ children }) => (
    <blockquote className="border-primary/40 text-muted-foreground my-2 border-s-2 ps-3">{children}</blockquote>
  ),
  a: ({ href, children }) => {
    if (href?.startsWith("#cite-")) {
      return (
        <sup className="bg-[color-mix(in_srgb,var(--primary)_15%,transparent)] text-primary mx-0.5 rounded px-1 text-[10px] font-semibold">
          {children}
        </sup>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
        {children}
      </a>
    );
  },
  code: ({ className, children }) =>
    className ? (
      <code className={`${className} block`}>{children}</code>
    ) : (
      <code className="bg-background/70 rounded px-1 py-0.5 font-mono text-[12px]">{children}</code>
    ),
  pre: ({ children }) => (
    <pre className="bg-background/70 border-border my-2 overflow-x-auto rounded-lg border p-2 font-mono text-[12px]">
      {children}
    </pre>
  ),
  table: ({ node }) => <TableauInteractif node={node as unknown as Noeud} />,
};

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="min-w-0 text-sm break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={composants}>
        {marquerCitations(content)}
      </ReactMarkdown>
    </div>
  );
}

export function formatMessage(content: string): ReactNode {
  return <MarkdownMessage content={content} />;
}
