# ARCA web

ARCA is the Next.js catalogue review interface for Galaxus product photography. The browser uses one origin for the interface, review API, voice and chat.

## Run the service

Use the repository Dockerfile to build on your Azure Container Registry or remote build host. It installs dependencies with the Bun version pinned in `package.json`. The resulting Linux image includes a Node runtime, Next.js standalone output, and the WebSocket gateway.

```sh
az acr build --registry "$ACR_NAME" --image "arca-web:$IMAGE_TAG" .
```

For an Apple `container` sandbox, start the local container system, pull the remote image, and run it with a local environment file. Configure `ARCA_API_URL` to an origin reachable by the container. In this example the host port and `PUBLIC_ORIGIN` both use port 3000.

```sh
cp -n .env.example .env
container system start
container run --rm --name arca-web --env-file .env --cpus 1 --memory 768M \
  --publish 127.0.0.1:3000:3000 "$WEB_IMAGE"
```

Open the origin configured in `PUBLIC_ORIGIN`. The local Compose configuration can also be checked with `docker compose config --quiet`. With a Compose runtime, `docker compose up --build` starts this web service for local development. Production deployment uses Azure Container Apps.

## Environment

| Variable | Setting |
| --- | --- |
| `ARCA_API_URL` | Trusted origin of the Rust backend, including scheme and optional port. |
| `PUBLIC_ORIGIN` | Exact origin served to the browser and allowed by the backend, such as `https://arca.example.org`. |
| `HOSTNAME`, `PORT` | Address and port for the public HTTP and WebSocket listener. |
| `NEXT_INTERNAL_PORT` | Distinct loopback port reserved for the internal Next.js server. |
| `ARCA_CSP_REPORT_ONLY` | Set to `true` for an initial policy observation rollout. Set to `false` to enforce the policy. |
| `ARCA_DEMO_VIDEO_EN_URL`, `ARCA_DEMO_VIDEO_ES_URL` | Distinct full MP4s narrated in English and Spanish. Each accepts a same-origin path or an HTTPS URL without credentials, a query, or a fragment. |
| `ARCA_DEMO_CAPTIONS_EN_URL`, `ARCA_DEMO_CAPTIONS_ES_URL` | Optional WebVTT for the corresponding spoken edition. Use same-origin paths or HTTPS URLs on that edition’s video origin. |
| `WEB_HOST_PORT`, `WEB_IMAGE_TAG` | Local Compose host port and image tag. |

Route ingress to the public listener with HTTP upgrade support. The backend must accept the same public origin and be reachable from the running container. The backend handles authentication, events at `/api/events`, and chat and voice at `/api/chat/ws`.

When serving the demonstration from a separate host, allow CORS GET/HEAD requests from `PUBLIC_ORIGIN`, byte-range requests for each MP4, and serve WebVTT as `text/vtt`. Open `/demo/en` and `/demo/es` to check each narrated film and its captions. The player also supports independent language choices, for example `/demo?lang=fr&audio=es` opens the Spanish film with a French interface.

## Check the application

From a remote build host or sandbox with Bun, run `bun install --frozen-lockfile`, `bun run lint` and `bun run build`. In production, start the packaged image with both origins configured. Visit `/` for the catalogue entry point or `/deck/202611281120` for the presentation.

Install the app from a supported browser over HTTPS, or use localhost for development. After the first successful online visit to the production build, open the installed app offline to view the translated reconnection screen. The offline store contains only that public screen and its static assets.
