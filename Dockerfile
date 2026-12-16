# Backend image (API, notification-service and audit-service use the same image, different command)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY workers ./workers
COPY scripts ./scripts
COPY public ./public
EXPOSE 3000
CMD ["node", "scripts/start.js"]
