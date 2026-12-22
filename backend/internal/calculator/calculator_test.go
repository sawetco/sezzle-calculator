package calculator

import (
	"errors"
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	number := func(n float64) *float64 { return &n }
	tests := []struct {
		name      string
		operation string
		a         float64
		b         *float64
		want      float64
		wantErr   error
	}{
		{"add zero", "add", -3, number(0), -3, nil},
		{"binary rounding", "add", 0.1, number(0.2), 0.30000000000000004, nil},
		{"subtract", "subtract", 0, number(4.5), -4.5, nil},
		{"multiply", "multiply", -3, number(-0.5), 1.5, nil},
		{"divide", "divide", 5, number(-2), -2.5, nil},
		{"integer power", "power", -2, number(3), -8, nil},
		{"negative power", "power", 2, number(-3), 0.125, nil},
		{"fractional power", "power", 9, number(0.5), 3, nil},
		{"zero to zero", "power", 0, number(0), 1, nil},
		{"square root", "sqrt", 2, nil, math.Sqrt2, nil},
		{"zero root", "sqrt", 0, nil, 0, nil},
		{"percent", "percent", -12.5, nil, -0.125, nil},
		{"underflow", "percent", math.SmallestNonzeroFloat64, nil, 0, nil},

		{"unknown", "log", 1, nil, 0, ErrUnsupportedOperation},
		{"missing operand", "add", 1, nil, 0, ErrMissingB},
		{"extra operand", "sqrt", 4, number(0), 0, ErrUnexpectedB},
		{"NaN", "sqrt", math.NaN(), nil, 0, ErrNonFiniteInput},
		{"negative infinity", "add", math.Inf(-1), number(1), 0, ErrNonFiniteInput},
		{"infinite exponent", "power", 1, number(math.Inf(1)), 0, ErrNonFiniteInput},
		{"divide by zero", "divide", 1, number(0), 0, ErrDivisionByZero},
		{"negative zero", "divide", 0, number(math.Copysign(0, -1)), 0, ErrDivisionByZero},
		{"negative root", "sqrt", -1, nil, 0, ErrInvalidRoot},
		{"negative base with fractional exponent", "power", -2, number(1.5), 0, ErrInvalidPower},
		{"zero with negative exponent", "power", 0, number(-1), 0, ErrInvalidPower},
		{"addition overflow", "add", math.MaxFloat64, number(math.MaxFloat64), 0, ErrOverflow},
		{"negative overflow", "multiply", -math.MaxFloat64, number(2), 0, ErrOverflow},
		{"division overflow", "divide", 1, number(math.SmallestNonzeroFloat64), 0, ErrOverflow},
		{"power overflow", "power", 2, number(1024), 0, ErrOverflow},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Calculate(tt.operation, tt.a, tt.b)
			if !errors.Is(err, tt.wantErr) || got != tt.want {
				t.Fatalf("got (%v, %v), want (%v, %v)", got, err, tt.want, tt.wantErr)
			}
		})
	}
}
