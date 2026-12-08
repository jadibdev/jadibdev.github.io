import type { Metadata } from "next";
import { oss } from "@/lib/oss";
import { Ledger } from "@/components/oss/Ledger";

export const metadata: Metadata = {
  title: "Open source",
  description: "Every pull request, issue and review thread in projects I don't own: landed, open and closed.",
};

export default function OpenSourcePage() {
  return <Ledger data={oss} />;
}
