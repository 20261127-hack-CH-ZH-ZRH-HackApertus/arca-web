export async function enterDemoSession() {
  const response = await fetch("/api/session/demo", {
    method: "POST",
    cache: "no-store",
  });
  if (!response.ok || (await response.json()).role !== "demo") {
    throw new Error("Demo session unavailable");
  }
}
