FROM node:22-slim

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
RUN mkdir -p public/uploads/teams public/uploads/golden

EXPOSE 5000
CMD ["node", "server.js"]
