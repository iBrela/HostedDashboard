# The dashboard, and the web server in front of the API. See HandymanBackend/deploy.
FROM --platform=$BUILDPLATFORM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY public public
COPY src src
RUN GENERATE_SOURCEMAP=false npm run build

FROM caddy:2-alpine
LABEL app=handyman
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/build /srv
