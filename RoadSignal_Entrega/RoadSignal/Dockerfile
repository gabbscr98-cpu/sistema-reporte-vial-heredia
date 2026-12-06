FROM node:24-alpine AS frontend
WORKDIR /app
COPY . .
RUN node build.mjs --spring
FROM maven:3.9.12-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src src
COPY --from=frontend /app/dist/portal.html /app/dist/practice.html dist/
RUN mvn -B verify
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/roadsignal-1.0.0.jar /app/roadsignal.jar
EXPOSE 8080
USER 10001
ENTRYPOINT ["java","-jar","/app/roadsignal.jar"]
