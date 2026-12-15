import ReactMarkdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

/**
 * Texte de message en Markdown (gras, italique, `code`, titres, listes, liens, citations).
 * Pas de HTML brut : react-markdown l'ignore, et les liens dangereux (javascript:…) sont retirés.
 * Chaque retour à la ligne est gardé (remark-breaks), comme avant le Markdown.
 */
const components: Components = {
  p: ({ children }) => <p className="m-0">{children}</p>,
  h1: ({ children }) => <h3 className="m-0 font-display text-[1.375rem] leading-tight font-bold">{children}</h3>,
  h2: ({ children }) => <h3 className="m-0 font-display text-[1.25rem] leading-tight font-bold">{children}</h3>,
  h3: ({ children }) => <h4 className="m-0 font-display text-[1.125rem] leading-tight font-bold">{children}</h4>,
  h4: ({ children }) => <h4 className="m-0 font-bold">{children}</h4>,
  h5: ({ children }) => <h4 className="m-0 font-bold">{children}</h4>,
  h6: ({ children }) => <h4 className="m-0 font-bold">{children}</h4>,
  ul: ({ children }) => <ul className="m-0 flex list-disc flex-col gap-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="m-0 flex list-decimal flex-col gap-1 pl-6">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="m-0 flex flex-col gap-2 border-l-4 border-line pl-4 text-ink-2">{children}</blockquote>
  ),
  hr: () => <hr className="my-1 w-full border-0 border-t border-line" />,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2">
      {children}
    </a>
  ),
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded-[6px] bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em]">{children}</code>
    ),
  pre: ({ children }) => (
    <pre className="m-0 overflow-x-auto rounded-[8px] bg-surface-2 px-4 py-3 font-mono text-[0.9em] leading-normal">{children}</pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="border-collapse text-[0.95em]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border border-line px-3 py-1.5 text-left font-bold">{children}</th>,
  td: ({ children }) => <td className="border border-line px-3 py-1.5">{children}</td>,
  img: ({ alt }) => <span>{alt}</span>,
};

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={["flex flex-col gap-3 break-words", className].filter(Boolean).join(" ")}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

/** Aperçu sur une ligne : le texte sans les symboles Markdown. */
export function plainPreview(body: string, max = 70) {
  return body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/(\*\*|__|\*|_|~~|`)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
