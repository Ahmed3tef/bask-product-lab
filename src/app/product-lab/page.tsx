import type { Metadata } from "next";
import { ConfiguratorLayout } from "@/features/configurator/components/ConfiguratorLayout";

export const metadata: Metadata = {
  title: "Product Lab · BASK",
  description: "Configure and preview pharmaceutical packaging in 3D. Concept visualization only.",
};

export default function ProductLabPage() {
  return <ConfiguratorLayout />;
}
