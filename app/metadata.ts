import type { Metadata } from "next";

export function docsMetadata(slug: string, title?: string): Metadata {
  const base = "https://commerce.axelyn.com/docs";
  return {
    title: title ? title + " · Bazaar Docs" : "Bazaar Docs",
    alternates: {
      canonical: slug ? base + "/" + slug : base,
      types: { "text/markdown": base + "/" + (slug || "overview") + ".md" },
    },
  };
}
