import type { Metadata } from "next";
import { Demo } from "@/features/demo/Demo";
import { demoMedia } from "@/features/demo/media";

export const metadata: Metadata = { title: "Demo" };

export default function DemoPage() {
  return <Demo media={demoMedia()} />;
}
