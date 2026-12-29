import pages from "./.wrangler/search.json" with { type: "json" };

const documents = pages.map(({ text, ...page }) => ({
  page, text, title: page.title.toLowerCase(), body: text.toLowerCase(),
}));

function search(query) {
  const phrase = query.toLowerCase()
    .replace(/^(?:how (?:can|do|should) (?:i|we)|how to|where can i|please) /, "")
    .replace(/[?!.]+$/, "") || query.toLowerCase();
  const terms = [...new Set(phrase.split(/\s+/))];
  const matches = [];

  for (const { page, title, text, body } of documents) {
    if (!terms.every(term => title.includes(term) || body.includes(term))) continue;
    const exact = body.indexOf(phrase);
    let score = title === phrase ? 100 : title.includes(phrase) ? 50 : 0;
    if (exact >= 0) score += 20;
    if (body.includes("### `" + phrase + "`")) score += 60;
    if (page.group === "API reference" && (phrase.startsWith("/") || phrase.includes("."))) score += 15;
    for (const term of terms) {
      if (title.includes(term)) score += 5;
    }
    const position = exact >= 0 ? exact : body.indexOf(terms.find(term => body.includes(term)) || "");
    const start = Math.max(0, position - 70);
    matches.push({ score, result: { ...page, excerpt: text.slice(start, start + 300) } });
  }
  return matches.sort((a, b) => b.score - a.score).map(match => match.result);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/docs/search") return env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    }
    const query = url.searchParams.get("q")?.trim().replace(/\s+/g, " ");
    if (!query) {
      return Response.json({
        usage: "GET /docs/search?q=stock%20levels&offset=0",
        description: "Search Bazaar documentation by title, task, API path or tool name. Follow markdown for the full guide.",
        index: "https://commerce.axelyn.com/docs/llms.txt",
      });
    }
    const offset = Number(url.searchParams.get("offset"));
    if (!Number.isSafeInteger(offset) || offset < 0 || query.length > 160 || query.split(" ").length > 12) {
      return Response.json({ error: "Use up to 12 terms and 160 characters, with a nonnegative integer offset." }, { status: 400 });
    }
    const matches = search(query);
    const results = matches.slice(offset, offset + 10);
    const next = offset + results.length;
    return Response.json({ query, total: matches.length, results,
      next: next < matches.length ? "/docs/search?q=" + encodeURIComponent(query) + "&offset=" + next : null,
    });
  },
};
