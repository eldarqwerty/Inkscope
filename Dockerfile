# The website and its server without any cloud AI. The model runs next to it in Ollama, see compose.yaml.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html vite.config.js ./
COPY public public
COPY src src
COPY shared shared
COPY scripts/copy-ocr.mjs scripts/
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/dist dist
COPY server server
COPY shared shared
COPY scripts/offline.mjs scripts/
USER node
EXPOSE 3000
CMD ["node", "scripts/offline.mjs"]
