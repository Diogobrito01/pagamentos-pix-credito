FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
# Usa npm install se não houver package-lock.json, caso contrário usa npm ci
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
RUN npm run build

FROM node:20-alpine AS production

# Configura timezone para America/Sao_Paulo
RUN apk add --no-cache tzdata
ENV TZ=America/Sao_Paulo

WORKDIR /app

COPY package*.json ./
# Usa npm install se não houver package-lock.json, caso contrário usa npm ci
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/main"]

