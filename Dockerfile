# Down Deep: a dependency-free Node server and the game's files
FROM node:22-alpine
WORKDIR /app
COPY package.json server.js accounts.js telegram.js CHANGELOG.md ./
COPY public ./public
ARG GIT_COMMIT=
ENV NODE_ENV=production PORT=8460 LOGS=/data GIT_COMMIT=$GIT_COMMIT
# the run log and players' saves live in /data: mount a volume there, and back it up
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8460
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:8460/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
