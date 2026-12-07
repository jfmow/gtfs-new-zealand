package main

import (
	"log"
	"math"
	"net/http"
	"net/http/pprof"
	"os"
	"runtime/debug"
	"runtime/metrics"
	"time"

	"github.com/sirupsen/logrus"
)

// startProfiling serves Go's pprof endpoints on PPROF_ADDR (e.g.
// 127.0.0.1:6060). Off unless that is set, and on its own listener so the
// public API never exposes it. See "Profiling" in ARCHITECTURE.md.
func startProfiling() {
	addr := os.Getenv("PPROF_ADDR")
	if addr == "" {
		return
	}
	mux := http.NewServeMux()
	mux.HandleFunc("/debug/pprof/", pprof.Index)
	mux.HandleFunc("/debug/pprof/cmdline", pprof.Cmdline)
	mux.HandleFunc("/debug/pprof/profile", pprof.Profile)
	mux.HandleFunc("/debug/pprof/symbol", pprof.Symbol)
	mux.HandleFunc("/debug/pprof/trace", pprof.Trace)
	s := &http.Server{Addr: addr, Handler: mux, ReadHeaderTimeout: 10 * time.Second}
	go func() {
		if err := s.ListenAndServe(); err != nil {
			logrus.WithError(err).Warn("pprof listener stopped")
		}
	}()
}

// watchMemoryLimit logs when the live heap gets close to GOMEMLIMIT. Over the
// limit the GC runs back to back, re-scanning the whole heap for nothing: that
// is how this process once sat at 2.5 cores while idle, with nothing in the
// logs to say why.
func watchMemoryLimit() {
	for wait := 5 * time.Minute; ; wait = time.Hour {
		time.Sleep(wait)
		limit := debug.SetMemoryLimit(-1)
		if live := liveHeapBytes(); nearMemoryLimit(live, limit) {
			log.Printf("memory: live heap is %d MiB of a %d MiB GOMEMLIMIT - the GC will burn CPU; raise GOMEMLIMIT", live>>20, limit>>20)
		}
	}
}

func liveHeapBytes() uint64 {
	sample := []metrics.Sample{{Name: "/gc/heap/live:bytes"}}
	metrics.Read(sample)
	if sample[0].Value.Kind() != metrics.KindUint64 {
		return 0
	}
	return sample[0].Value.Uint64()
}

// nearMemoryLimit: over 80% of the limit (math.MaxInt64 means none is set).
func nearMemoryLimit(live uint64, limit int64) bool {
	return limit > 0 && limit != math.MaxInt64 && float64(live) > 0.8*float64(limit)
}
