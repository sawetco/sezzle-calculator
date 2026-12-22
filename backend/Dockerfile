FROM golang:1.27-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS build
WORKDIR /src
COPY go.mod main.go ./
COPY internal ./internal
RUN CGO_ENABLED=0 go build -trimpath -o /calculator .

FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
COPY --from=build /calculator /usr/local/bin/calculator
USER 65534:65534
ENV LISTEN_ADDR=:8173
EXPOSE 8173
ENTRYPOINT ["calculator"]
