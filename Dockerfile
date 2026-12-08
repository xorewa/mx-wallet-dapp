# Use the official Node.js image
FROM node:24 AS build

# Set the working directory
WORKDIR /app

COPY . .

# Install dependencies
RUN npm install -g pnpm@11.5.0
RUN pnpm install --frozen-lockfile
RUN pnpm run build-placeholder

# Production image
FROM nginx:alpine

# Copy the build files to the Nginx HTML directory
COPY --from=build /app/build /usr/share/nginx/html
COPY ./entrypoint.sh .
RUN chmod +x entrypoint.sh

# Expose port 80
EXPOSE 80
CMD ["./entrypoint.sh"]
