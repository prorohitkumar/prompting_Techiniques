ARG CI_REGISTRY_BASE
FROM $CI_REGISTRY_BASE/node:20-alpine

# Install nginx, supervisor, curl, wget
RUN apk update && apk add --no-cache \
    nginx \
    supervisor \
    curl \
    wget

# Set working directory
WORKDIR /app

# ------------------------
# Server setup (using pre-built artifacts from CI)
# ------------------------
COPY server ./server

# ------------------------
# Copy pre-built client to NGINX web root (from CI artifacts)
# ------------------------
COPY client/dist /var/www/html

# ------------------------
# NGINX config
# ------------------------
COPY default.conf /etc/nginx/http.d/default.conf

# ------------------------
# Supervisor config
# ------------------------
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# env add to server
COPY .env server/.env

EXPOSE 7001 7000

CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
