# Build the validator separately so the application and renderer never ship its dependencies.
FROM node:26-alpine AS schema-validator
WORKDIR /validator
ADD https://github.com/codetot-web/schema-test.git#f395034cc26010e57e04afa97b47d8fddea8b969 .
RUN npm ci --ignore-scripts --no-audit --no-fund && npm run build && cp -R src/vocab/data dist/
COPY scripts/schema/ ./
RUN --network=none node --test check-schema.test.mjs
ENTRYPOINT ["node", "/validator/check-schema.mjs"]

FROM node:26-alpine AS node-with-fonts

# Sharp delegates SVG text rendering to librsvg/Pango. Alpine does not include a font by default,
# which makes every social-card glyph render as a missing-character box.
RUN apk add --no-cache fontconfig font-dejavu

FROM node-with-fonts AS build

WORKDIR /app
ENV PATH=/app/node_modules/.bin:$PATH
COPY package.json ./
COPY package-lock.json ./
RUN npm ci --silent
COPY . ./
RUN npm run build
RUN --network=none --mount=type=bind,from=schema-validator,source=/validator,target=/validator \
    node /validator/check-schema.mjs build/client
RUN npm run datasets:check

# Renders the documents again without rebuilding the app. Run against the same build the serving
# container was made from, it rewrites HTML, `.data` and the sitemap while every hashed asset — and
# the container serving it — stays exactly where it was.
FROM node-with-fonts AS renderer

WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
COPY package-lock.json ./
RUN npm ci --omit=dev --silent
COPY --from=build /app/build/server ./build/server
COPY scripts ./scripts
# Application sources used by the unbundled renderer scripts.
COPY src/utils/urlSlugs.mjs ./src/utils/urlSlugs.mjs
COPY src/config/comparisons.mjs ./src/config/comparisons.mjs
COPY src/config/research.mjs ./src/config/research.mjs
COPY src/config/*Resources.json ./src/config/
COPY src/config/sensorDimensions.mjs ./src/config/sensorDimensions.mjs

# Catch missing imports in the production image, where the source tree is absent.
RUN --network=none node --input-type=module -e "import './scripts/prerender.mjs'; import './scripts/content-refresh.mjs'"

# Publish refreshed redirects together with the documents, then gracefully reload Nginx.
ENV PRERENDER_OUT=/documents/next \
    SITEMAP_OUTPUT=/documents/next/sitemap.xml \
    NGINX_REDIRECTS_OUTPUT=/documents/nginx-redirects.conf
CMD ["sh", "-c", "node scripts/prerender.mjs --out \"$PRERENDER_OUT\" && node scripts/content-refresh.mjs prepare /documents"]

# production environment
FROM nginx:stable-perl
COPY --from=build /app/build/client /usr/share/nginx/html
COPY etc/404.html /usr/share/nginx/html/404.html
COPY --from=build /app/build/nginx-redirects.conf /etc/nginx/conf.d/00-legacy-redirects-map.conf
COPY etc/security-headers.conf /etc/nginx/security-headers.conf
COPY etc/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
