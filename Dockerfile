# --- Stage 1: tiny image with the static site ---
FROM nginx:1.27-alpine

# Drop the default nginx site config and replace with ours
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the static site into the web root.
# Everything in the project root that the landing references is included.
WORKDIR /usr/share/nginx/html

# Keep the image small: only the files the landing actually loads.
COPY Landing.html         ./index.html
COPY Logo.html            ./logo.html
COPY landing-app.jsx      ./landing-app.jsx
COPY landing-product-mock.jsx ./landing-product-mock.jsx
COPY tweaks-panel.jsx     ./tweaks-panel.jsx
COPY brand                ./brand

# Healthcheck endpoint is just /healthz served by nginx
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
