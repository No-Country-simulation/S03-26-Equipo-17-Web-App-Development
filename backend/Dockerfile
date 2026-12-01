FROM maven:3.9.14-eclipse-temurin-25 AS build
WORKDIR /app

COPY . .

RUN chmod +x mvnw && ./mvnw clean package -DskipTests

FROM eclipse-temurin:25-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 7860

ENTRYPOINT ["sh", "-c", "exec java -jar app.jar --server.port=${PORT:-${SERVER_PORT:-7860}}"]