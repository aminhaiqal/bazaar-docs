import { docsPath } from "./paths";
import { readFile } from "node:fs/promises";
import path from "node:path";

type Block = {
  width: number;
  height?: number;
  style?: string;
  text?: string;
  runs?: { style: string; text: string }[];
  image?: string;
  tag?: "h1" | "h2";
  id?: string;
  href?: string;
  children?: Block[];
  fill?: boolean;
  compact?: boolean;
  hero?: boolean;
  art?: boolean;
  tracking?: number;
  align?: "center" | "right";
};

type DocumentData = { desktop: Block; mobile?: Block };

export async function readDocument(name: string): Promise<DocumentData> {
  const file = path.join(process.cwd(), "app", "content", name + ".json");
  return JSON.parse(await readFile(file, "utf8"));
}

function breakPaths(text?: string) {
  if (!text?.includes("/") || text.startsWith("/")) return text;
  return text.split(/(?<=\/)/).map((part, i) => (
    <span key={i}>{i > 0 && <wbr />}{part}</span>
  ));
}

function renderBlock(block: Block, index: number, inLink = false) {
  const { image, text, style, width, height, children, id } = block;
  if (image) {
    return <img key={index} src={docsPath("/images/" + image)} alt="" width={width} height={height} />;
  }

  const href = inLink ? undefined : block.href;
  const action = href === "/menu" || href?.startsWith("/search-");
  const Tag = action ? "button" : href ? "a" : block.tag || (text ? "p" : "div");
  const classes = [
    style, text ? "copy" : "box", block.compact && "compact", text?.startsWith("/") && "endpoint",
    block.art && "illustration", block.hero && "hero",
    width <= 44 && "fixed-size",
  ].filter(Boolean).join(" ");

  return (
    <Tag key={index} id={id} className={classes}
      style={{ width: block.fill ? "100%" : width, minHeight: height, textAlign: block.align, letterSpacing: block.tracking }}
      href={href && !action ? docsPath(href) : undefined}
      data-panel={action ? href.slice(1) : undefined}
      aria-label={action ? (href === "/menu" ? "Open navigation" : children?.[0]?.text || "Search docs") : undefined}>
      {block.runs?.map((run, i) => <span key={i} className={run.style} style={{ letterSpacing: block.tracking }}>{run.text}</span>) ?? breakPaths(text)}
      {children?.map((child, i) => renderBlock(child, i, Boolean(href) || inLink))}
    </Tag>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return blocks.map((block, i) => renderBlock(block, i));
}

function Layout({ frame, variant }: { frame: Block; variant: string }) {
  const sections = frame.children!;
  return (
    <div className={variant}>
      <header>{renderBlock(sections[0], 0)}</header>
      <main><Blocks blocks={sections.slice(1, -1)} /></main>
      <footer>{renderBlock(sections.at(-1)!, 0)}</footer>
    </div>
  );
}

export default async function Document({ slug }: { slug: string }) {
  const page = await readDocument(slug);
  return (
    <>
      <Layout frame={page.desktop} variant="desktop" />
      <Layout frame={page.mobile!} variant="mobile" />
    </>
  );
}
