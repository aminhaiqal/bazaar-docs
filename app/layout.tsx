import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/roboto-mono";
import "./globals.css";
import "./design.css";
import { Blocks, readDocument } from "./document";
import Panels from "./panels";

export const metadata: Metadata = { title: "Bazaar Docs" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const menu = await readDocument("menu");
  const searches = await Promise.all(["suggestions", "payments", "products", "setup"].map(async name => {
    const data = await readDocument("search-" + name);
    return [name, <>
      <div className="desktop"><Blocks blocks={data.desktop.children!.slice(1)} /></div>
      <div className="mobile"><Blocks blocks={data.mobile!.children!.slice(1)} /></div>
    </>];
  }));
  return (
    <html lang="en">
      <head>
        <link rel="describedby" type="text/plain" href="https://commerce.axelyn.com/docs/llms.txt" />
        <link rel="sitemap" type="application/xml" href="https://commerce.axelyn.com/docs/sitemap.xml" />
        <link rel="search" type="application/json" href="https://commerce.axelyn.com/docs/search" />
      </head>
      <body>
        {children}
        <Panels menu={<Blocks blocks={menu.desktop.children!} />} searches={Object.fromEntries(searches)} />
      </body>
    </html>
  );
}
