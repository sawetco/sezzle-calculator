package api_test

import (
	"encoding/json"
	"io"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/iotest"

	"sezzle-calculator/internal/api"
)

const (
	endpoint = "/api/v1/calculate"
	add      = `{"operation":"add","a":5,"b":3}`
)

func serve(t *testing.T, method, path, mediaType string, body io.Reader) *httptest.ResponseRecorder {
	t.Helper()
	r := httptest.NewRequest(method, path, body)
	r.Header.Set("Content-Type", mediaType)
	w := httptest.NewRecorder()
	api.ServeHTTP(w, r)
	if got := w.Header().Get("Content-Type"); got != "application/json" {
		t.Errorf("Content-Type = %q", got)
	}
	return w
}

func TestCalculate(t *testing.T) {
	tests := []struct{ body, want string }{
		{add, `{"result":8}`},
		{`{"a":0,"b":0,"operation":"subtract"}`, `{"result":0}`},
		{`{"operation":"multiply","a":-1.5,"b":2e1}`, `{"result":-30}`},
		{`{"operation":"divide","a":2,"b":4}`, `{"result":0.5}`},
		{`{"operation":"power","a":2,"b":0}`, `{"result":1}`},
		{`{"operation":"sqrt","a":0}`, `{"result":0}`},
		{`{"operation":"percent","a":5}`, `{"result":0.05}`},
		{add + strings.Repeat(" ", 1024-len(add)), `{"result":8}`},
	}
	for _, tt := range tests {
		w := serve(t, "POST", endpoint, "application/json; charset=utf-8", strings.NewReader(tt.body))
		if w.Code != 200 || strings.TrimSpace(w.Body.String()) != tt.want {
			t.Errorf("POST %.60s: got %d %s, want 200 %s", tt.body, w.Code, w.Body, tt.want)
		}
	}
}

func checkError(t *testing.T, w *httptest.ResponseRecorder, status int, code string) {
	t.Helper()
	var body struct {
		Error struct{ Code, Message string }
	}
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatalf("Invalid error response: %v", err)
	}
	if w.Code != status || body.Error.Code != code || body.Error.Message == "" {
		t.Fatalf("got %d %s, want %d %s with a message", w.Code, w.Body, status, code)
	}
}

func TestInvalidRequests(t *testing.T) {
	for name, body := range map[string]string{
		"empty":                  "",
		"non-object":             "[]",
		"not JSON":               "hello",
		"missing operation":      `{"a":1}`,
		"empty operation":        `{"operation":"","a":1}`,
		"missing first operand":  `{"operation":"sqrt"}`,
		"invalid operation type": `{"operation":[1],"a":1}`,
		"unknown field":          `{"operation":"sqrt","a":1,"c":3}`,
		"wrong case":             `{"Operation":"sqrt","a":3}`,
		"duplicate":              `{"operation":"sqrt","a":1,"\u0061":2}`,
		"truncated":              `{"a":1`,
		"mismatched delimiter":   `{"operation":"sqrt","a":4]`,
		"missing colon":          `{"a" 2}`,
		"trailing comma":         `{"a":1,}`,
		"multiple objects":       add + add,
		"trailing text":          add + "!",
		"invalid UTF-8":          "{\"operation\":\"\xff\",\"a\":1}",
		"null":                   `{"operation":"add","a":null,"b":0}`,
		"null is not absent":     `{"operation":"sqrt","a":4,"b":null}`,
		"string":                 `{"operation":"add","a":1,"b":"0"}`,
		"boolean":                `{"operation":"sqrt","a":true}`,
		"nested":                 `{"operation":"sqrt","a":{}}`,
		"overflow":               `{"operation":"sqrt","a":1e309}`,
		"not finite":             `{"operation":"sqrt","a":NaN}`,
	} {
		t.Run(name, func(t *testing.T) {
			w := serve(t, "POST", endpoint, "application/json", strings.NewReader(body))
			checkError(t, w, 400, "invalid_request")
		})
	}
}

func TestCalculationErrors(t *testing.T) {
	for code, body := range map[string]string{
		"unsupported_operation": `{"operation":"ADD","a":0,"b":1}`,
		"missing_operand":       `{"operation":"divide","a":1}`,
		"unexpected_operand":    `{"operation":"sqrt","a":1,"b":0}`,
		"division_by_zero":      `{"operation":"divide","a":1,"b":0}`,
		"invalid_root":          `{"operation":"sqrt","a":-1}`,
		"invalid_power":         `{"operation":"power","a":0,"b":-1}`,
		"overflow":              `{"operation":"power","a":2,"b":1024}`,
	} {
		t.Run(code, func(t *testing.T) {
			w := serve(t, "POST", endpoint, "application/json", strings.NewReader(body))
			checkError(t, w, 422, code)
		})
	}
}

func TestTransportErrors(t *testing.T) {
	for _, mediaType := range []string{"", "text/plain", "application/jsonp"} {
		checkError(t, serve(t, "POST", endpoint, mediaType, strings.NewReader(add)), 415, "unsupported_media_type")
	}
	oversized := strings.NewReader(add + strings.Repeat(" ", 1025-len(add)))
	checkError(t, serve(t, "POST", endpoint, "application/json", oversized), 413, "body_too_large")
	broken := iotest.ErrReader(io.ErrUnexpectedEOF)
	checkError(t, serve(t, "POST", endpoint, "application/json", broken), 400, "invalid_request")
	checkError(t, serve(t, "GET", "/other", "", nil), 404, "not_found")
}

func TestMethods(t *testing.T) {
	for _, tt := range []struct{ method, path, allow string }{
		{"GET", endpoint, "POST"}, {"PUT", endpoint, "POST"}, {"POST", "/health", "GET, HEAD"},
	} {
		w := serve(t, tt.method, tt.path, "", nil)
		checkError(t, w, 405, "method_not_allowed")
		if allow := w.Header().Get("Allow"); allow != tt.allow {
			t.Errorf("Allow = %q, want %q", allow, tt.allow)
		}
	}
}

func TestHealth(t *testing.T) {
	w := serve(t, "GET", "/health", "", nil)
	if w.Code != 200 || strings.TrimSpace(w.Body.String()) != `{"status":"ok"}` {
		t.Fatalf("GET /health: got %d %s", w.Code, w.Body)
	}
}
