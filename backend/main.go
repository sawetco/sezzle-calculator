package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"sezzle-calculator/internal/api"
)

func main() {
	addr := os.Getenv("LISTEN_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8173"
	}
	server := &http.Server{
		Addr:              addr,
		Handler:           http.HandlerFunc(api.ServeHTTP),
		ReadHeaderTimeout: 3 * time.Second,
		ReadTimeout:       5 * time.Second,
		WriteTimeout:      5 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("Calculator API listening on %s", addr)
	log.Fatal(server.ListenAndServe())
}
