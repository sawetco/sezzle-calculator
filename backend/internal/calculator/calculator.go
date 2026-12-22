// Package calculator evaluates one real-valued operation at a time.
package calculator

import (
	"errors"
	"math"
)

var (
	ErrUnsupportedOperation = errors.New("unsupported operation")
	ErrMissingB             = errors.New("this operation requires a second number")
	ErrUnexpectedB          = errors.New("this operation accepts only one number")
	ErrNonFiniteInput       = errors.New("operands must be finite numbers")
	ErrDivisionByZero       = errors.New("cannot divide by zero")
	ErrInvalidRoot          = errors.New("cannot take the square root of a negative number")
	ErrInvalidPower         = errors.New("power is undefined for these real numbers")
	ErrOverflow             = errors.New("result exceeds the supported numeric range")
)

// Calculate uses float64 arithmetic. Only sqrt and percent take a nil b.
func Calculate(operation string, a float64, b *float64) (float64, error) {
	switch operation {
	case "sqrt", "percent":
		if b != nil {
			return 0, ErrUnexpectedB
		}
	case "add", "subtract", "multiply", "divide", "power":
		if b == nil {
			return 0, ErrMissingB
		}
	default:
		return 0, ErrUnsupportedOperation
	}
	if !finite(a) || (b != nil && !finite(*b)) {
		return 0, ErrNonFiniteInput
	}

	var result float64
	switch operation {
	case "add":
		result = a + *b
	case "subtract":
		result = a - *b
	case "multiply":
		result = a * *b
	case "divide":
		if *b == 0 {
			return 0, ErrDivisionByZero
		}
		result = a / *b
	case "power":
		if (a == 0 && *b < 0) || (a < 0 && math.Trunc(*b) != *b) {
			return 0, ErrInvalidPower
		}
		result = math.Pow(a, *b)
	case "sqrt":
		if a < 0 {
			return 0, ErrInvalidRoot
		}
		result = math.Sqrt(a)
	case "percent":
		result = a / 100
	}
	if !finite(result) {
		return 0, ErrOverflow
	}
	return result, nil
}

func finite(value float64) bool {
	return !math.IsInf(value, 0) && !math.IsNaN(value)
}
