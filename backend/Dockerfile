# ---- build ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src src
RUN ./mvnw -q -B package -DskipTests && cp target/*.jar app.jar

# ---- run ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 prabha && mkdir -p /app/uploads && chown prabha /app/uploads
COPY --from=build /src/app.jar app.jar
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
USER prabha
ENV SPRING_PROFILES_ACTIVE=prod \
    STORAGE_DIR=/app/uploads \
    JAVA_OPTS="-XX:MaxRAMPercentage=75"
EXPOSE 8085
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
