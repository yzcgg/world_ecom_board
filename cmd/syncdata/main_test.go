package main

import "testing"

func TestChangePercent(t *testing.T) {
	if got := changePercent(100, 110); got != 10 {
		t.Fatalf("expected 10, got %v", got)
	}
	if got := changePercent(0, 110); got != 0 {
		t.Fatalf("expected zero fallback, got %v", got)
	}
}

func TestConvertUSDToCNY(t *testing.T) {
	rows := []observation{
		{IndicatorID: "wti", ObservationDate: "2026-01-02", Value: 70},
		{IndicatorID: "wti", ObservationDate: "2026-01-03", Value: 72},
	}
	fxRows := []observation{
		{IndicatorID: "usdcny", ObservationDate: "2026-01-01", Value: 7.1},
		{IndicatorID: "usdcny", ObservationDate: "2026-01-03", Value: 7.2},
	}

	converted := convertUSDToCNY(rows, fxRows)
	if len(converted) != 2 {
		t.Fatalf("expected 2 rows, got %d", len(converted))
	}
	if converted[0].Value != 497 {
		t.Fatalf("expected 497, got %v", converted[0].Value)
	}
	if converted[1].Value != 518.4 {
		t.Fatalf("expected 518.4, got %v", converted[1].Value)
	}
	if converted[0].NativeValue == nil || *converted[0].NativeValue != 70 {
		t.Fatalf("expected native value 70, got %#v", converted[0].NativeValue)
	}
}

func TestConvertUSDOzToCNYPerGram(t *testing.T) {
	rows := []observation{
		{IndicatorID: "gold", ObservationDate: "2026-01-01", Value: 3110.35},
	}
	fxRows := []observation{
		{IndicatorID: "usdcny", ObservationDate: "2026-01-01", Value: 7.2},
	}

	converted := convertUSDOzToCNYPerGram(rows, fxRows)
	if len(converted) != 1 {
		t.Fatalf("expected 1 row, got %d", len(converted))
	}
	if converted[0].Value != 720 {
		t.Fatalf("expected 720, got %v", converted[0].Value)
	}
	if converted[0].NativeValue == nil || *converted[0].NativeValue != 3110.35 {
		t.Fatalf("expected native value 3110.35, got %#v", converted[0].NativeValue)
	}
}
