FROM node:24-bookworm-slim
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
USER node
EXPOSE 4003
HEALTHCHECK --interval=20s --timeout=5s CMD node -e "fetch('http://127.0.0.1:4003/health').then(r=>process.exit(r.ok?0:1))"
CMD ["node","services/analytics-service/server.js"]
