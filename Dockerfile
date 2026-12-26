FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

RUN mkdir -p /app/public/assets/uploads

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "server/app.js"]
