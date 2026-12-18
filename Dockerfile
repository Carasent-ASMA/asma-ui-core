FROM node:24.14.1 AS build
WORKDIR /app
COPY . .
RUN npm i -g pnpm
RUN pnpm install
RUN pnpm build-storybook

FROM nginx:1.31.11@sha256:cacb487b866d9ff19a3c0080eff3cd5279eb9fdf7cb87a8d7b2a48670c558d05
COPY --from=build /app/storybook-static/ /var/www/
COPY ./nginx.conf /etc/nginx/conf.d/default.conf
