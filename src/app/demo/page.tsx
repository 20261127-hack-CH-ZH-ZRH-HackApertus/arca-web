import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Demo } from "@/features/demo/Demo";
import { demoMedia, selectDemoAudio } from "@/features/demo/media";

export const metadata: Metadata = { title: "Demo" };

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [query, jar] = await Promise.all([searchParams, cookies()]);
  const initialAudio = selectDemoAudio(
    query.audio,
    query.lang,
    jar.get("arca-language")?.value,
  );
  return <Demo media={demoMedia()} initialAudio={initialAudio} />;
}
