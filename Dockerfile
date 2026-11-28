FROM node:26-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

RUN chown node:node /app
COPY --chown=node:node website ./website

USER node
WORKDIR /app/website

EXPOSE 80

CMD ["node", "config/index.mjs"]