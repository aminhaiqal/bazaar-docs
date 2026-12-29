import { docsMetadata } from "./metadata";
import Document from "./document";

export const metadata = docsMetadata("");

export default function Home() {
  return <Document slug="overview" />;
}
