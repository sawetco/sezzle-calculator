// Package api exposes the calculator through a JSON HTTP interface.
package api

import (
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"

	"sezzle-calculator/internal/calculator"
)

const maxBody = 1024

func ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	switch r.URL.Path {
	case "/health":
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			methodNotAllowed(w, "GET, HEAD")
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	case "/api/v1/calculate":
		if r.Method != http.MethodPost {
			methodNotAllowed(w, "POST")
			return
		}
		calculate(w, r)
	default:
		fail(w, http.StatusNotFound, "not_found", "Endpoint not found.")
	}
}

func calculate(w http.ResponseWriter, r *http.Request) {
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		fail(w, http.StatusUnsupportedMediaType, "unsupported_media_type", "Use Content-Type application/json.")
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxBody))
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			fail(w, http.StatusRequestEntityTooLarge, "body_too_large", "Limit the request to 1024 bytes.")
		} else {
			fail(w, http.StatusBadRequest, "invalid_request", "Could not read the request body.")
		}
		return
	}
	req, err := parseRequest(body)
	if err != nil {
		fail(w, http.StatusBadRequest, "invalid_request", err.Error())
		return
	}
	result, err := calculator.Calculate(req.operation, *req.a, req.b)
	if err != nil {
		fail(w, http.StatusUnprocessableEntity, errorCodes[err], err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]float64{"result": result})
}

var errorCodes = map[error]string{
	calculator.ErrUnsupportedOperation: "unsupported_operation",
	calculator.ErrMissingB:             "missing_operand",
	calculator.ErrUnexpectedB:          "unexpected_operand",
	calculator.ErrNonFiniteInput:       "invalid_number",
	calculator.ErrDivisionByZero:       "division_by_zero",
	calculator.ErrInvalidRoot:          "invalid_root",
	calculator.ErrInvalidPower:         "invalid_power",
	calculator.ErrOverflow:             "overflow",
}

func methodNotAllowed(w http.ResponseWriter, allow string) {
	w.Header().Set("Allow", allow)
	fail(w, http.StatusMethodNotAllowed, "method_not_allowed", "Use "+allow+" for this endpoint.")
}

func fail(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]any{"error": map[string]string{"code": code, "message": message}})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}
