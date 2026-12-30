import { PassThrough } from "node:stream";

import { createReadableStreamFromReadable } from "@react-router/node";
import { renderToPipeableStream } from "react-dom/server";
import type { EntryContext, RouterContextProvider } from "react-router";
import { ServerRouter } from "react-router";

import type { LibraryJson } from "./api/library.api";
import { browseLibraryQuery } from "./queries/library.query";
import { queryClient } from "./queryClient";
import { provideEarlyStyles } from "./utils/prerenderStyles";

const renderTimeout = 30_000;
// Give React Router one second to flush a timed-out loader before aborting React.
export const streamTimeout = renderTimeout - 1000;

// The refresh script runs outside Vite. Seed the query client inside the compiled
// server bundle so every route sees the same catalogue that supplied its paths.
export const seedPrerenderLibrary = (library: LibraryJson) => {
  queryClient.clear();
  queryClient.setQueryData(browseLibraryQuery().queryKey, library);
};

/**
 * Copied from the React Router default entry to change one thing: this build never streams.
 *
 * The default picks `onShellReady` unless the request comes from a known bot or the app is in SPA
 * mode. Prerendering is neither — it sends no user agent, and `ssr: false` + `prerender` is not SPA
 * mode — so every generated document was emitted mid-stream: a Suspense fallback inline, the real
 * page in a trailing `<div hidden>`, and a `$RC` script to swap them once React boots. Anything
 * that does not run JavaScript (link unfurlers, non-executing crawlers, reader modes) therefore saw
 * a loading spinner instead of the page.
 *
 * `onAllReady` waits for every Suspense boundary to settle and writes the finished markup inline,
 * which is what React documents it for: crawlers and static generation.
 */
export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext: RouterContextProvider,
) {
  // https://httpwg.org/specs/rfc9110.html#HEAD
  if (request.method.toUpperCase() === "HEAD") {
    return new Response(null, { status: responseStatusCode, headers: responseHeaders });
  }

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      abort(
        new Error(
          `Render timed out after ${renderTimeout} ms for ${new URL(request.url).pathname}`,
        ),
      );
    }, renderTimeout);

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        onAllReady() {
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeoutId);
              callback();
            },
          });

          responseHeaders.set("Content-Type", "text/html");
          pipe(body);

          // This is static generation, so finish collecting HTML before returning it. Shared
          // Emotion rules emitted by later siblings must be available before their first use.
          void new Response(createReadableStreamFromReadable(body)).text().then(
            (html) =>
              resolve(
                new Response(provideEarlyStyles(html), {
                  headers: responseHeaders,
                  status: responseStatusCode,
                }),
              ),
            reject,
          );
        },
        onShellError(error: unknown) {
          clearTimeout(timeoutId);
          reject(error);
        },
        onError(error: unknown) {
          responseStatusCode = 500;
          console.error(error);
        },
      },
    );
  });
}
