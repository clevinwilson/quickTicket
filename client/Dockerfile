ARG NODE_VERSION=24-alpine
FROM node:${NODE_VERSION} AS runtime

WORKDIR /app
COPY package.json .
RUN npm install
COPY . .

CMD ["npm", "run", "dev"]