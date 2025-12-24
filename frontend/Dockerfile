FROM node:22.13.1-alpine AS base
WORKDIR /app
RUN apk add --no-cache git

# Dependencies installer
FROM base AS deps
COPY package*.json ./
RUN npm ci

# Local dev
FROM deps AS local
COPY . .
ENV CHOKIDAR_USEPOLLING=true
ENV WATCHPACK_POLLING=true
EXPOSE 5173
CMD ["npm", "run", "dev"]

# Dev environment builder
FROM deps AS dev-builder
COPY . .
ENV VITE_ENV=development
RUN npm run build

# Dev env
FROM base AS dev
COPY --from=dev-builder /app/dist-waitlist /app/dist-waitlist
COPY --from=dev-builder /app/node_modules /app/node_modules
COPY --from=dev-builder /app/package.json /app/package.json
ENV VITE_ENV=development
EXPOSE 5173
CMD ["npm", "run", "preview"]

# Staging environment builder
FROM deps AS staging-builder
COPY . .
ENV VITE_ENV=staging
RUN npm run build

# Staging env
FROM base AS staging
COPY --from=staging-builder /app/dist-waitlist /app/dist-waitlist
COPY --from=staging-builder /app/node_modules /app/node_modules
COPY --from=staging-builder /app/package.json /app/package.json
ENV VITE_ENV=staging
EXPOSE 5173
CMD ["npm", "run", "preview"]

# Production builder - waitlist only
FROM deps AS prod-builder
COPY . .
ENV VITE_ENV=production
RUN npm run build

# Production env
FROM base AS prod
COPY --from=prod-builder /app/dist-waitlist /app/dist-waitlist
COPY --from=prod-builder /app/node_modules /app/node_modules
COPY --from=prod-builder /app/package.json /app/package.json
ENV VITE_ENV=production
EXPOSE 5173
CMD ["npm", "run", "preview"]