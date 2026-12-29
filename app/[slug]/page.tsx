import { docsMetadata } from "../metadata";
import catalog from "../catalog.json";
import Document from "../document";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.filter(page => page.slug).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const page = catalog.find(entry => entry.slug === slug);
  return docsMetadata(slug, page?.title);
}

export default async function Guide({ params }: Props) {
  const { slug } = await params;
  return <Document slug={slug} />;
}
