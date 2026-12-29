FROM node:22-alpine AS build
RUN npm install -g pnpm@10.28.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/ui/package.json packages/ui/
COPY apps/console/package.json apps/console/
RUN pnpm install --frozen-lockfile --filter @sportex/console...
COPY packages packages
COPY apps/console apps/console
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @sportex/shared build && pnpm --filter @sportex/console build

FROM node:22-alpine
WORKDIR /repo
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001
COPY --from=build /repo/apps/console/.next/standalone ./
COPY --from=build /repo/apps/console/.next/static apps/console/.next/static
COPY --from=build /repo/apps/console/public apps/console/public
USER node
EXPOSE 3001
CMD ["node", "apps/console/server.js"]
