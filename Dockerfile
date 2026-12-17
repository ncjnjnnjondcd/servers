FROM node:24-alpine
ARG SERVICE_NAME=expense-service
ENV SERVICE_NAME=${SERVICE_NAME}
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx nest build ${SERVICE_NAME}

CMD ["sh", "-c", "node dist/apps/${SERVICE_NAME}/apps/${SERVICE_NAME}/src/main.js"]
