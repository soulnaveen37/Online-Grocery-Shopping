# syntax=docker/dockerfile:1

# ---- build ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw && ./mvnw -B -q dependency:go-offline
COPY src/ src/
RUN ./mvnw -B -q -DskipTests package && cp target/freshcart-*.jar app.jar

# ---- runtime ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN groupadd --system freshcart && useradd --system --gid freshcart --home-dir /app --shell /usr/sbin/nologin freshcart
COPY --from=build --chown=freshcart:freshcart /workspace/app.jar /app/app.jar
USER freshcart
EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=docker \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
