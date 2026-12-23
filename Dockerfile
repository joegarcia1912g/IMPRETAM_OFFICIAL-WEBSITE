FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY web/package*.json web/
RUN npm ci
COPY third-party/ third-party/
COPY web/ web/
# Vite bundles the local API and slicer imports when loading the config.
COPY server/ server/
COPY scripts/laminadores.mjs scripts/
RUN npm run build:origin

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 IMPRETAM_DB=/data/impretam.sqlite IMPRETAM_BACKUPS=/data/respaldos
COPY package.json package-lock.json precios.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir /data && chown node:node /data
COPY --from=build /app/web/dist web/dist
COPY --from=build /app/web/src web/src
COPY --from=build /app/web/package.json web/
COPY --from=build /app/web/node_modules web/node_modules
COPY drizzle/*.sql drizzle/
COPY server/ server/
COPY scripts/backup.mjs scripts/
USER node
EXPOSE 3000
CMD ["node", "server/start.mjs"]
