import { apiConfig } from "@/lib/api-server/config";
import { proxyRequest, serviceUnavailable } from "@/lib/api-server/proxy";

export const runtime = "nodejs";

async function handle(request: Request) {
  const config = apiConfig(request.url);
  return config ? proxyRequest(request, config) : serviceUnavailable();
}

export { handle as GET, handle as POST, handle as DELETE, handle as HEAD };
