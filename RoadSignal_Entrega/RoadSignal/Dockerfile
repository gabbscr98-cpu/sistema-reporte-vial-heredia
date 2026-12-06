FROM node:24-alpine AS frontend
WORKDIR /app
COPY . .
RUN node build.mjs --spring
FROM maven:3.9.12-eclipse-temurin-25 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
COPY frontend/recursos/ frontend/recursos/
COPY --from=frontend /app/dist/portal.html /app/dist/practice.html dist/
RUN mvn -B verify
FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /app/target/roadsignal-1.0.0.jar /app/roadsignal.jar
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
EXPOSE 8080
USER 10001
ENTRYPOINT ["sh","/app/docker-entrypoint.sh"]
