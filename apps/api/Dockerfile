FROM node:22-alpine
RUN npm install -g pnpm@10.28.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @sportex/shared build && pnpm --filter @sportex/api build
WORKDIR /repo/apps/api
USER node
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
