import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  demoMedia,
  demoMediaOrigins,
  selectDemoAudio,
} from "../src/features/demo/media.ts";

const pair = {
  ARCA_DEMO_VIDEO_EN_URL: "https://film.example.org/final/english.mp4",
  ARCA_DEMO_VIDEO_ES_URL: "https://pelicula.example.org/final/espanol.mp4",
  ARCA_DEMO_CAPTIONS_EN_URL: "https://film.example.org/final/english.vtt",
  ARCA_DEMO_CAPTIONS_ES_URL: "/captions/espanol.vtt",
};
const silent =
  "eac015b687e0bd567096bfef83a3c432e2379900b43486622a243fcb4cb72e48";

test("two independently published narrations carry only their own timed captions", () => {
  assert.deepEqual(demoMedia(pair), {
    en: {
      src: pair.ARCA_DEMO_VIDEO_EN_URL,
      origin: "https://film.example.org",
      captions: [{ lang: "en", src: pair.ARCA_DEMO_CAPTIONS_EN_URL }],
    },
    es: {
      src: pair.ARCA_DEMO_VIDEO_ES_URL,
      origin: "https://pelicula.example.org",
      captions: [{ lang: "es", src: pair.ARCA_DEMO_CAPTIONS_ES_URL }],
    },
  });
  const one = demoMedia({ ARCA_DEMO_VIDEO_ES_URL: "/films/es.mp4" });
  assert.equal(one.en, null);
  assert.deepEqual(one.es, {
    src: "/films/es.mp4",
    origin: null,
    captions: [],
  });
});

test("caption-only, instrumental and generic releases never surface as narrated media", () => {
  const instrumental =
    "19e4b0fb0025a59ccef3e694e8ced3c864548a596bbeb84685a056e24295dd57";
  for (const key of ["ARCA_DEMO_VIDEO_EN_URL", "ARCA_DEMO_VIDEO_ES_URL"]) {
    assert.deepEqual(
      demoMedia({
        [key]: `https://media.example.org/demo/${instrumental}/arca-demo.mp4`,
      }),
      { en: null, es: null },
    );
  }
  assert.deepEqual(
    demoMedia({ ARCA_DEMO_VIDEO_URL: "https://film.example.org/music.mp4" }),
    { en: null, es: null },
  );
  for (const src of [
    `/demo/${silent}/arca-demo.mp4`,
    `https://cdn.example.org/demo/${silent.toUpperCase()}/arca-demo.mp4`,
    `/demo/%65${silent.slice(1)}/arca-demo.mp4`,
  ]) {
    assert.deepEqual(
      demoMedia({ ARCA_DEMO_VIDEO_EN_URL: src, ARCA_DEMO_VIDEO_ES_URL: src }),
      { en: null, es: null },
    );
  }
  assert.equal(
    demoMedia({ ...pair, ARCA_DEMO_CAPTIONS_ES_URL: `/demo/${silent}/old.vtt` })
      .es.captions.length,
    0,
  );
});

test("the two audio choices must identify distinct files", () => {
  for (const [en, es] of [
    ["/films/demo.mp4", "/films/demo.mp4"],
    ["https://web.example.org/films/demo.mp4", "/films/x/../demo.mp4"],
    [
      "https://FILM.example.org:443/demo.mp4",
      "https://film.example.org/demo.mp4",
    ],
  ])
    assert.deepEqual(
      demoMedia({
        PUBLIC_ORIGIN: "https://web.example.org",
        ARCA_DEMO_VIDEO_EN_URL: en,
        ARCA_DEMO_VIDEO_ES_URL: es,
      }),
      { en: null, es: null },
    );
  assert.ok(demoMedia({ ...pair, PUBLIC_ORIGIN: "data:invalid" }).en);
});

test("media admits public paths and HTTPS files with no sensitive parameters", () => {
  for (const value of [
    undefined,
    "",
    "//outside.example/demo.mp4",
    "/\\outside.example/demo.mp4",
    "javascript:alert(1)",
    "http://outside.example/demo.mp4",
    "/api/export.mp4",
    "/x/../api/photo.mp4",
    "/%61pi/export.mp4",
    "/%2foutside.example/demo.mp4",
    "/demo.mp4?sig=secret",
    "https://user:password@example.org/demo.mp4",
    "https://*.example.org/demo.mp4",
    "https://example.org/demo.mp4#token",
    "/movie.vtt",
    " https://example.org/demo.mp4",
  ])
    assert.equal(
      demoMedia({ ARCA_DEMO_VIDEO_EN_URL: value }).en,
      null,
      String(value),
    );
  assert.equal(
    demoMedia({
      ...pair,
      ARCA_DEMO_CAPTIONS_EN_URL: "https://other.example.org/en.vtt",
    }).en.captions.length,
    0,
  );
});

test("only registered non-self origins extend the demo document's media policy", () => {
  for (const route of ["/demo", "/demo/"])
    assert.deepEqual(
      demoMediaOrigins(route, demoMedia(pair), "https://film.example.org"),
      ["https://pelicula.example.org"],
    );
  for (const route of ["/", "/demo/other", "/workspace/review", "/api/demo"])
    assert.deepEqual(demoMediaOrigins(route, demoMedia(pair), null), []);
  assert.deepEqual(
    demoMediaOrigins(
      "/demo",
      demoMedia({
        ...pair,
        ARCA_DEMO_VIDEO_ES_URL: "https://film.example.org/es.mp4",
      }),
      null,
    ),
    ["https://film.example.org"],
  );
  assert.deepEqual(
    demoMediaOrigins(
      "/demo",
      demoMedia({ ARCA_DEMO_VIDEO_EN_URL: "/en.mp4" }),
      null,
    ),
    [],
  );
});

test("explicit audio overrides independent UI preferences and repeated selection is rejected", () => {
  for (const [audio, locale, stored, expected] of [
    ["en", "es", "es", "en"],
    ["es", "fr", "en", "es"],
    [null, "es", "en", "es"],
    [undefined, "de", "es", "en"],
    ["de", "fr", "es", "en"],
    [undefined, undefined, "es", "es"],
    [["en", "es"], "es", "en", "es"],
    [null, ["en", "es"], "en", "en"],
    [undefined, undefined, undefined, "en"],
  ])
    assert.equal(selectDemoAudio(audio, locale, stored), expected);
});
