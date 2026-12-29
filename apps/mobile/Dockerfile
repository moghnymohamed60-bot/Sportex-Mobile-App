# The browser version of the app. Phones get the app from the stores.
FROM node:22-alpine AS build
RUN npm install -g pnpm@10.28.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY apps/mobile/package.json apps/mobile/
RUN pnpm install --frozen-lockfile --filter @sportex/mobile...
COPY packages packages
COPY apps/mobile apps/mobile
# The address of the API as the browser reaches it. It becomes part of the app.
ARG EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL EXPO_NO_TELEMETRY=1 CI=1
RUN pnpm --filter @sportex/shared build && pnpm --filter @sportex/mobile build

FROM nginx:1.29-alpine
COPY apps/mobile/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/mobile/dist /usr/share/nginx/html
EXPOSE 8081
