package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"unicode/utf8"
)

type request struct {
	operation string
	a, b      *float64
}

// Decoding straight into a struct would accept duplicate and mis-cased keys.
func parseRequest(body []byte) (request, error) {
	var req request
	invalid := errors.New("Send one valid JSON object.")
	dec := json.NewDecoder(bytes.NewReader(body))
	dec.UseNumber()
	first, err := dec.Token()
	if err != nil || first != json.Delim('{') || !utf8.Valid(body) {
		return req, invalid
	}
	seen := make(map[string]bool)
	for dec.More() {
		token, err := dec.Token()
		key, ok := token.(string)
		if err != nil || !ok {
			return req, invalid
		}
		if seen[key] {
			return req, errors.New("Duplicate field.")
		}
		seen[key] = true
		value, err := dec.Token()
		if err != nil {
			return req, invalid
		}
		switch key {
		case "operation":
			req.operation, ok = value.(string)
			if !ok {
				return req, errors.New("Operation must be a string.")
			}
		case "a", "b":
			number, ok := value.(json.Number)
			if !ok {
				return req, fmt.Errorf("%s must be a JSON number.", key)
			}
			n, err := number.Float64()
			if err != nil {
				return req, fmt.Errorf("%s is outside the supported numeric range.", key)
			}
			if key == "a" {
				req.a = &n
			} else {
				req.b = &n
			}
		default:
			return req, errors.New("Only operation, a and b are accepted.")
		}
	}
	if _, err := dec.Token(); err != nil {
		return req, invalid
	}
	if _, err := dec.Token(); err != io.EOF {
		return req, invalid
	}
	if req.operation == "" {
		return req, errors.New("Provide operation as a non-empty string.")
	}
	if req.a == nil {
		return req, errors.New("Provide a as a JSON number.")
	}
	return req, nil
}
