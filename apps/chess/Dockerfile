# Use a Node.js runtime as the base image
FROM node:24-alpine

WORKDIR /auraflux

# Copy workspace manifests first for layer caching
COPY package.json package-lock.json ./
COPY apps/auth/package.json apps/auth/
COPY apps/chess/package.json apps/chess/
COPY apps/storybook/package.json apps/storybook/
COPY packages/design-system/package.json packages/design-system/
COPY packages/shared-core/package.json packages/shared-core/

# Single workspace install at root, matching local development
RUN npm install

WORKDIR /auraflux/apps/chess

EXPOSE 5173

CMD ["npm", "run", "dev"]
