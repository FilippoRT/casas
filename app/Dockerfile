FROM node:24-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8795 \
    DATA_DIR=/data

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY . .

RUN mkdir -p /data && chown -R node:node /app /data

USER node

EXPOSE 8795

CMD ["npm", "start"]
