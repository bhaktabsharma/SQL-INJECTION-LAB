FROM node:20-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && chown -R node:node /app
ENV HOST=0.0.0.0
USER node
EXPOSE 3000
CMD ["npm", "start"]
