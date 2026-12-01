FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=3001 \
    UPLOAD_ROOT=/data/uploads

WORKDIR /app

# Layer dependency dipisah agar tidak di-install ulang setiap kode berubah.
# `npm ci` dipakai bila package-lock.json tersedia (build yang reproducible).
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi \
    && npm cache clean --force

COPY . .

# Folder upload berada di luar /app agar bisa dipasang sebagai volume persisten
RUN mkdir -p /data/uploads logs && chown -R node:node /app /data

USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

CMD ["node", "server.js"]
