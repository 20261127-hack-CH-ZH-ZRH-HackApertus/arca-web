import { strict as assert } from "node:assert";
import { test } from "node:test";
import { demoMedia } from "../src/features/demo/media.ts";

test("only canonical public local MP4 paths and HTTPS files can reach the player", () => {
  for (const value of [
    undefined,
    "",
    "//outside.example/demo.mp4",
    "/\\outside.example/demo.mp4",
    "javascript:alert(1)",
    "http://outside.example/demo.mp4",
    "/api/export.mp4",
    "/x/../api/photo.mp4",
    "/%2foutside.example/demo.mp4",
    "/demo.mp4?sig=secret",
    "https://user:password@example.org/demo.mp4",
    "https://*.example.org/demo.mp4",
    "https://example.org/demo.mp4#token",
    "/movie.vtt",
    " https://example.org/demo.mp4",
  ])
    assert.equal(
      demoMedia({ ARCA_DEMO_VIDEO_URL: value }),
      null,
      String(value),
    );
  assert.deepEqual(demoMedia({ ARCA_DEMO_VIDEO_URL: "/public/demo.mp4" }), {
    src: "/public/demo.mp4",
    origin: null,
    captions: [],
  });
  assert.deepEqual(
    demoMedia({
      ARCA_DEMO_VIDEO_URL: "https://media.example.org/films/demo.mp4",
      ARCA_DEMO_CAPTIONS_EN_URL: "https://media.example.org/films/demo-en.vtt",
      ARCA_DEMO_CAPTIONS_ES_URL: "/film/demo-es.vtt",
    }),
    {
      src: "https://media.example.org/films/demo.mp4",
      origin: "https://media.example.org",
      captions: [
        { lang: "en", src: "https://media.example.org/films/demo-en.vtt" },
        { lang: "es", src: "/film/demo-es.vtt" },
      ],
    },
  );
});

test("a caption cannot widen the permitted external host or transport", () => {
  assert.deepEqual(
    demoMedia({
      ARCA_DEMO_VIDEO_URL: "https://media.example.org/demo.mp4",
      ARCA_DEMO_CAPTIONS_EN_URL: "https://other.example.org/demo-en.vtt",
      ARCA_DEMO_CAPTIONS_ES_URL: "http://media.example.org/demo-es.vtt",
    })?.captions,
    [],
  );
});
