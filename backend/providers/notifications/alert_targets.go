package notifications

import (
	"fmt"
	"sync"

	"github.com/jfmow/gtfs"
)

// subscriptionTargets is every stop and route anyone subscribes to. The alert
// and cancellation crons load it once per run, so they only do per-stop and
// per-route work for things somebody is actually watching.
type subscriptionTargets struct {
	stops  map[string]bool // parent stop ids
	routes map[string]bool // route ids
}

func (v *Database) subscriptionTargets() (subscriptionTargets, error) {
	t := subscriptionTargets{stops: map[string]bool{}, routes: map[string]bool{}}
	for _, q := range []struct {
		query string
		into  map[string]bool
	}{
		{`SELECT DISTINCT parent_stop FROM stops`, t.stops},
		{`SELECT DISTINCT route_id FROM route_subscriptions`, t.routes},
	} {
		if err := v.collectIDs(q.query, q.into); err != nil {
			return subscriptionTargets{}, fmt.Errorf("failed to load subscription targets: %w", err)
		}
	}
	return t, nil
}

func (v *Database) collectIDs(query string, into map[string]bool) error {
	rows, cancel, err := v.queryContext(query)
	if err != nil {
		return err
	}
	defer cancel()
	defer rows.Close()
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return err
		}
		into[id] = true
	}
	return rows.Err()
}

// watchesAny reports whether anyone subscribes to one of a region's stops.
// parentStops is the region's child-or-parent id -> parent stop cache.
func (t subscriptionTargets) watchesAny(parentStops map[string]gtfs.Stop) bool {
	if len(t.stops) == 0 {
		return false
	}
	for _, parent := range parentStops {
		if t.stops[parent.StopId] {
			return true
		}
	}
	return false
}

// alertStopLookup remembers which stops a route serves and which routes serve
// a stop. Both queries read every stop_time involved (up to ~100k rows for one
// SEQ route) and the alerts cron asks for the same ones every 30 s, but the
// answers only change with the static feed - so one lookup lives until the
// next feed refresh (see SetupNotificationsRoutes).
type alertStopLookup struct {
	mu           sync.Mutex
	stopsByRoute map[string][]string
	routesByStop map[string][]string

	queryStops  func(routeID string) ([]gtfs.Stop, error)
	queryRoutes func(stopID string) ([]gtfs.Route, error)
}

func newAlertStopLookup(queryStops func(string) ([]gtfs.Stop, error), queryRoutes func(string) ([]gtfs.Route, error)) *alertStopLookup {
	return &alertStopLookup{
		stopsByRoute: map[string][]string{},
		routesByStop: map[string][]string{},
		queryStops:   queryStops,
		queryRoutes:  queryRoutes,
	}
}

// stopsFor returns the ids of the stops a route serves, in the query's order.
// Errors (including "no stops") aren't remembered.
func (l *alertStopLookup) stopsFor(routeID string) ([]string, error) {
	return remember(&l.mu, l.stopsByRoute, routeID, l.queryStops, func(s gtfs.Stop) string { return s.StopId })
}

// routesFor returns the ids of the routes serving a stop.
func (l *alertStopLookup) routesFor(stopID string) ([]string, error) {
	return remember(&l.mu, l.routesByStop, stopID, l.queryRoutes, func(r gtfs.Route) string { return r.RouteId })
}

func remember[T any](mu *sync.Mutex, memo map[string][]string, key string, query func(string) ([]T, error), id func(T) string) ([]string, error) {
	mu.Lock()
	defer mu.Unlock()
	if ids, ok := memo[key]; ok {
		return ids, nil
	}
	found, err := query(key)
	if err != nil {
		return nil, err
	}
	// GetStopsByRouteId repeats a stop for each sequence number it has.
	seen := make(map[string]bool, len(found))
	ids := []string{}
	for _, f := range found {
		if s := id(f); !seen[s] {
			seen[s] = true
			ids = append(ids, s)
		}
	}
	memo[key] = ids
	return ids, nil
}
