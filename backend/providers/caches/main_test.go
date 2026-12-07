package caches

import (
	"reflect"
	"testing"

	"github.com/jfmow/gtfs"
)

func TestShareTripStops(t *testing.T) {
	trip := func(headsign string, ids ...string) []gtfs.Stop {
		var out []gtfs.Stop
		for i, id := range ids {
			out = append(out, gtfs.Stop{StopId: id, StopHeadsign: headsign, Sequence: i + 1})
		}
		return out
	}
	input := map[string][]gtfs.Stop{
		"a1":       trip("City", "1", "2", "3"),
		"a2":       trip("City", "1", "2", "3"),
		"headsign": trip("Airport", "1", "2", "3"),
		"short":    trip("City", "1", "2"),
	}
	got, err := shareTripStops(input)
	if err != nil {
		t.Fatal(err)
	}
	if len(got) != len(input) {
		t.Fatalf("got %d trips, want %d", len(got), len(input))
	}
	for id, stops := range input {
		if !reflect.DeepEqual(got[id].Stops, stops) || got[id].LowestSequence != 1 {
			t.Errorf("%s: got %+v, want %+v from sequence 1", id, got[id], stops)
		}
	}
	if &got["a1"].Stops[0] != &got["a2"].Stops[0] {
		t.Error("identical trips don't share their stops")
	}
	if &got["a1"].Stops[0] == &got["headsign"].Stops[0] {
		t.Error("trips with different headsigns share stops")
	}
}
