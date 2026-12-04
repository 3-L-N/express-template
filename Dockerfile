# This Docker file creates an image that runs the project
# It has multiple build stages; including the express app and nginx

#################################
# Express app
#################################
FROM node:26-alpine AS express

# The following commands will run within this directory
WORKDIR /usr/local/app

COPY package.json package-lock.json ./
COPY package.json package-lock.json ./

# For production use BOTH --omit=dev --ignore-scripts together, or husky
# (uninstalled) is called stopping image from working
RUN npm ci --omit=dev --ignore-scripts
COPY website ./website
EXPOSE 8000
CMD ["npm", "start"]

###########################
# NGINX
###########################
FROM nginx AS nginx
COPY nginx/nginx.conf /etc/nginx/templates/default.conf.template

###########################
# CERTBOT
###########################
FROM certbot/certbot AS certbot