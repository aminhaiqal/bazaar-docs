import { readFileSync, writeFileSync } from "node:fs";

const root = "https://commerce.axelyn.com/docs";
const output = ".wrangler/site/docs";
const read = path => JSON.parse(readFileSync(path, "utf8"));
const write = (name, data) => writeFileSync(output + "/" + name, data + "\n");
const catalog = read("app/catalog.json");
const markdown = slug => root + "/" + (slug || "overview") + ".md";
const group = slug => {
  if (/^api(-|$)/.test(slug)) return "API reference";
  if (/^mcp(-|$)/.test(slug)) return "MCP";
  if (/^assistant(-|$)/.test(slug)) return "Bazaar Assistant";
  if (/^store(-|$)/.test(slug)) return "Store guides";
  return "Handbook and tutorials";
};

function words(node) {
  if (node.text) return [node.text];
  return node.children?.flatMap(words) ?? [];
}

function render(node) {
  const parts = words(node);
  if (!parts.length || node.href?.startsWith("#")) return "";
  if (node.href?.startsWith("/search-")) return "- [Search documentation](" + root + "/search)";
  if (node.href) {
    const url = node.href.startsWith("/") ? markdown(node.href.slice(1)) : node.href;
    return "- [" + parts.join(" — ").replace(/\s*→$/, "") + "](" + url + ")";
  }
  if (node.text) {
    if (node.tag === "h1") return "";
    if (node.tag === "h2") return "## " + node.text;
    return node.text;
  }
  const children = node.children.filter(child => words(child).length);
  const [first, second] = parts;
  if (first === "Previous" || first === "Next") return "";

  // The API cards have a method/path/status row, an operation name and optional field rows.
  if (/^(GET|POST|DELETE|PUT|PATCH)$/.test(first) && second?.startsWith("/")) {
    if (parts.length === 2) return "`" + first + " " + second + "`";
    if (children[1]?.style === "type323") {
      const [, , status] = words(children[0]);
      const lines = ["### `" + first + " " + second + "`", words(children[1]).join(" ")];
      if (status) lines.push("- Success: " + status);
      const fields = children.slice(2).flatMap(words);
      for (let i = 0; i < fields.length; i += 2) {
        lines.push("- " + fields[i] + ": `" + fields[i + 1] + "`");
      }
      return lines.join("\n");
    }
  }
  if (children.every(child => ["type154", "type155", "type156", "type392"].includes(child.style))) {
    const code = parts.join("\n");
    const language = code.startsWith("{") ? "json" : code.startsWith("curl ") ? "bash" : "";
    return "```" + language + "\n" + code + "\n```";
  }
  if (children[0].style === "type297") return "- `" + first + "` — " + second;
  if (children.length === 2 && /^\d+$/.test(first) && parts.length === 2) {
    return children[1].tag === "h2" ? "## " + second : first + ". " + second;
  }
  if (children[0].tag === "h2" && /^\d+$/.test(second) && parts.length === 2) return "## " + first;
  if (children.length === 2 && children.every(child => child.text && !child.href && !child.tag) && first.length < 45) {
    return "- **" + first + "** — " + second;
  }
  return children.map(render).filter(Boolean).join("\n\n");
}

const pages = catalog.map(({ slug, title }) => {
  const frame = read("app/content/" + (slug || "overview") + ".json").desktop;
  const main = frame.children.slice(1, -1);
  // Reading layouts put the article between navigation and the optional contents list.
  const sections = main.length === 1 ? main[0].children[1].children : main;
  const intro = sections[0];
  const heading = words(intro).findIndex(text => text === title);
  const summary = words(intro).slice(heading + 1).find(text => text.length > 45) || "";
  const url = root + (slug ? "/" + slug : "");
  const content = sections.map(render).filter(Boolean).join("\n\n")
    .replace(/\n\n(?=(?:- |\d+\. ))/g, "\n");
  const body = "# " + title + "\n\nSource: " + url + "\n\n" + content;
  if (!content || body.includes("undefined\n") || body.includes("`undefined`")) throw Error(slug);
  write((slug || "overview") + ".md", body);
  return { title, url, markdown: markdown(slug), group: group(slug), summary, body };
});

const index = [
  "# Bazaar documentation",
  "> Guides for Bazaar merchants, developers and AI assistants. Each link below returns Markdown without site navigation.",
  "Search the documentation with GET " + root + "/search?q=stock%20levels. Results include excerpts and source URLs.",
  "[Complete Markdown collection](" + root + "/llms-full.txt) · [Sitemap](" + root + "/sitemap.xml)",
];
for (const category of new Set(pages.map(p => p.group))) {
  const entries = pages.filter(p => p.group === category);
  index.push("## " + category, entries.map(p => "- [" + p.title + "](" + p.markdown + ")" + (p.summary ? ": " + p.summary : "")).join("\n"));
}
write("llms.txt", index.join("\n\n"));
write("llms-full.txt", pages.map(p => p.body).join("\n\n---\n\n"));
write("sitemap.xml", ['<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map(p => "  <url><loc>" + p.url + "</loc></url>"), "</urlset>"].join("\n"));
writeFileSync(".wrangler/site/_headers", `/docs/*.md
  Content-Type: text/markdown; charset=utf-8
/docs
  Link: <${root}/llms.txt>; rel="describedby"; type="text/plain", <${root}/sitemap.xml>; rel="sitemap"
`);
writeFileSync(".wrangler/search.json", JSON.stringify(pages.map(({summary, body, ...page}) => ({
  ...page, text: body.split("\n").slice(4).join("\n").replace(/\]\(https?:[^)]+\)/g, "]").replace(/\s+/g, " ")
}))));
