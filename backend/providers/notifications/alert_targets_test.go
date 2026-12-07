package notifications

import (
	"errors"
	"reflect"
	"testing"

	"github.com/jfmow/gtfs"
	"github.com/jfmow/gtfs/realtime/proto"
)

func TestGetStopsForAlertQueriesOncePerRouteAndStop(t *testing.T) {
	queries := map[string]int{}
	lookup := newAlertStopLookup(
		func(route string) ([]gtfs.Stop, error) {
			queries["route "+route]++
			if route != "R1" {
				return nil, errors.New("no stops found")
			}
			// One stop twice, as a route's patterns give it two sequences.
			return []gtfs.Stop{{StopId: "a1", Sequence: 1}, {StopId: "a1", Sequence: 2}, {StopId: "b1"}}, nil
		},
		func(stop string) ([]gtfs.Route, error) {
			queries["stop "+stop]++
			return []gtfs.Route{{RouteId: "R1"}, {RouteId: "R2"}}, nil
		},
	)
	a, b := gtfs.Stop{StopId: "A"}, gtfs.Stop{StopId: "B"}
	parents := map[string]gtfs.Stop{"a1": a, "b1": b}
	id := func(s string) *string { return &s }
	alert := &proto.Alert{InformedEntity: []*proto.EntitySelector{
		{StopId: id("b1")}, {RouteId: id("R1")}, {RouteId: id("gone")},
	}}
	want := []AlertEntities{{RouteId: "R1", Stop: b}, {RouteId: "R2", Stop: b}, {RouteId: "R1", Stop: a}}

	for run := 0; run < 3; run++ {
		if got := getStopsForAlert(alert, parents, lookup); !reflect.DeepEqual(got, want) {
			t.Fatalf("run %d: got %+v, want %+v", run, got, want)
		}
	}
	if queries["route R1"] != 1 || queries["stop b1"] != 1 {
		t.Errorf("answers weren't reused: %v", queries)
	}
	if queries["route gone"] != 3 {
		t.Errorf("a failed query was remembered: %v", queries)
	}
}

func TestSubscriptionTargets(t *testing.T) {
	db := newTestDatabase(t)
	for _, q := range []string{
		`INSERT INTO notifications (id, endpoint, p256dh, auth, created) VALUES (1, 'e1', 'p', 'a', 0), (2, 'e2', 'p', 'a', 0)`,
		`INSERT INTO stops (clientId, parent_stop) VALUES (1, 'A'), (2, 'A'), (2, 'B')`,
		`INSERT INTO route_subscriptions (clientId, route_id) VALUES (1, 'R1')`,
	} {
		if _, err := db.execContext(q); err != nil {
			t.Fatal(err)
		}
	}
	got, err := db.subscriptionTargets()
	if err != nil {
		t.Fatal(err)
	}
	want := subscriptionTargets{stops: map[string]bool{"A": true, "B": true}, routes: map[string]bool{"R1": true}}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
	if !got.watchesAny(map[string]gtfs.Stop{"a1": {StopId: "A"}}) || got.watchesAny(map[string]gtfs.Stop{"c1": {StopId: "C"}}) {
		t.Error("watchesAny doesn't match by parent stop id")
	}
}
