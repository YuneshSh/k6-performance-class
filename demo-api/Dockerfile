FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY public ./public
ENV PORT=3333
EXPOSE 3333
HEALTHCHECK --interval=5s --timeout=2s --retries=10 CMD wget -qO- http://localhost:3333/health || exit 1
USER node
CMD ["node", "server.js"]
