FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-fund --no-audit && npm cache clean --force
COPY --chown=node:node . .
RUN mkdir -p /app/data /app/backups && chown -R node:node /app/data /app/backups
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4174 DATA_DIR=/app/data
USER node
EXPOSE 4174
VOLUME ["/app/data", "/app/backups"]
CMD ["node", "server/index.mjs"]
