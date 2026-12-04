#!/usr/bin/env bash

# Create an .env file if it dosent exist
if [ ! -f .env ]; then
  cp .env.example .env
fi

# Create a self signed certificate if one isnt there yet
if [ ! -f nginx/fullchain.pem ] || [ ! -f nginx/privkey.pem ]; then
  openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout nginx/privkey.pem \
    -out nginx/fullchain.pem \
    -subj '/CN=localhost' \
    -addext 'subjectAltName=DNS:localhost'
fi