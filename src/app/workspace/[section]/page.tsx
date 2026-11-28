import { notFound } from "next/navigation";
import { isSection } from "@/features/workspace/sections";
import { Workspace } from "@/features/workspace/Workspace";

export default async function WorkspacePage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  return <Workspace section={section} />;
}
