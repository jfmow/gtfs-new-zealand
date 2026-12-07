package main

import (
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime/debug"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/jfmow/at-trains-api/providers"
	"github.com/jfmow/at-trains-api/providers/caches"
	"github.com/jfmow/gtfs"
	rt "github.com/jfmow/gtfs/realtime"
	"github.com/joho/godotenv"
	"github.com/labstack/echo/v5"
	"github.com/labstack/echo/v5/middleware"
	"github.com/sirupsen/logrus"
	"gopkg.in/natefinch/lumberjack.v2"
)

var rateLimiterConfig = middleware.RateLimiterConfig{
	Skipper: middleware.DefaultSkipper,
	Store: middleware.NewRateLimiterMemoryStoreWithConfig(
		middleware.RateLimiterMemoryStoreConfig{Rate: 10, Burst: 30, ExpiresIn: 3 * time.Minute},
	),
	IdentifierExtractor: func(ctx echo.Context) (string, error) {
		id := ctx.RealIP()
		return id, nil
	},
	ErrorHandler: func(context echo.Context, err error) error {
		return context.JSON(http.StatusForbidden, nil)
	},
	DenyHandler: func(context echo.Context, identifier string, err error) error {
		return context.JSON(http.StatusTooManyRequests, nil)
	},
}

var localTimeZone, _ = time.LoadLocation("Pacific/Auckland")

// region bundles everything needed to stand up one transit region's API.
type region struct {
	name    string
	group   *echo.Group
	gtfsURL string
	gtfsKey gtfs.ApiKey
	dbName  string
	// tz is the timezone the feed's schedule is written in; nil = NZ.
	tz *time.Location

	rtKey      string
	rtHeader   string
	rtInterval time.Duration
	rtVehicles string
	rtTrips    string
	rtAlerts   string
	// rtCombined, when set, is one feed carrying vehicles, trip updates and
	// alerts together - used instead of the three URLs above, so each refresh
	// costs one request rather than three.
	rtCombined string

	gtfs   gtfs.Database
	rt     rt.Realtime
	rtErr  error
	caches caches.Caches
}

func (r *region) timeZone() *time.Location {
	if r.tz != nil {
		return r.tz
	}
	return localTimeZone
}

var aestZone, _ = time.LoadLocation("Australia/Brisbane")

func main() {
	//Loads a .env file in the current dir
	err := godotenv.Load()
	if err != nil {
		fmt.Println("Error loading .env file")
	}

	// The process holds several hundred MB of long-lived GTFS/stop caches, so
	// the default GOGC=100 (let the heap double before collecting) means a
	// transient journey-plan allocation can push RSS over GOMEMLIMIT and send
	// the GC into a CPU-burning death spiral on the Pi. A tighter target keeps
	// the heap flatter at a small, steady CPU cost. Override with GOGC_PERCENT.
	gcPercent := 60
	if v := os.Getenv("GOGC_PERCENT"); v != "" {
		if n, perr := strconv.Atoi(v); perr == nil && n > 0 {
			gcPercent = n
		}
	}
	debug.SetGCPercent(gcPercent)

	logrus.SetOutput(&lumberjack.Logger{
		Filename:   filepath.Join(getWorkDir(), "logs", "api.log"),
		MaxSize:    100, // megabytes
		MaxBackups: 10,
		MaxAge:     7,    // days
		Compress:   true, // gzip old logs
	})
	logrus.SetFormatter(&logrus.JSONFormatter{})

	startProfiling()
	go watchMemoryLimit()

	e := echo.New()
	// Client IP for the rate limiter and logs: only believe X-Forwarded-For
	// when the request came through a trusted proxy (loopback/private ranges,
	// plus TRUSTED_PROXIES), otherwise use the TCP peer. echo's default trusts
	// any client-supplied header, which let callers pick their own limiter key.
	e.IPExtractor = echo.ExtractIPFromXFFHeader(trustedProxyOptions()...)

	e.Use(TraceIDMiddleware())
	e.Use(RequestLoggerMiddleware())

	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins: []string{"*"},
		AllowMethods: []string{"GET", "POST", "OPTIONS"},
		AllowHeaders: []string{echo.HeaderOrigin, echo.HeaderContentType, echo.HeaderAccept, echo.HeaderAuthorization, "X-Trace-ID"},
	}))

	// Every endpoint takes small form/query input; nothing legitimate is near this.
	e.Use(middleware.BodyLimit(64 << 10))

	// One shared per-client limiter for every region: the regions share the
	// planner slots, notifications DB and host, so limiting only /at left the
	// rest open.
	e.Use(middleware.RateLimiterWithConfig(rateLimiterConfig))

	//e.GET("/logs", GetLogsHandler)

	// MapKit JS tokens for the Android app's Apple map (and the web): signed
	// here because Apple's unrestricted dashboard tokens last only 7 days.
	mapkit, mkErr := newMapkitSignerFromEnv()
	if mkErr != nil {
		logrus.WithError(mkErr).Warn("MapKit tokens disabled")
		mapkit = nil
	}
	e.GET("/mapkit/token", mapkitTokenHandler(mapkit))

	atApi := e.Group("/at")
	mlApi := e.Group("/wel")
	seqAPI := e.Group("/seq")
	christchurchApi := e.Group("/christ")

	atApiKey, found := os.LookupEnv("AT_APIKEY")
	if !found {
		panic("Auckland transport api key Env not found")
	}
	metlinkApiKey, found := os.LookupEnv("WEL_APIKEY")
	if !found {
		panic("metlink api key Env not found")
	}
	christchurchApiKey, found := os.LookupEnv("CHRISTCHURCH_APIKEY")
	if !found {
		panic("Christchurch api key Env not found")
	}

	regions := []*region{
		{
			name: "at", group: atApi,
			gtfsURL: "https://gtfs.at.govt.nz/gtfs.zip", dbName: "atfgtfs",
			// AT's key is capped at 35,000 requests a week. One combined
			// request every 17.78 s is at most 34,016 a week even if something
			// keeps it polling around the clock - ~1,000 spare for retries.
			rtKey: atApiKey, rtHeader: "Ocp-Apim-Subscription-Key", rtInterval: 17780 * time.Millisecond,
			rtCombined: "https://api.at.govt.nz/realtime/legacy",
		},
		{
			name: "wel", group: mlApi,
			gtfsURL: "https://static.opendata.metlink.org.nz/v1/gtfs/full.zip", dbName: "welgtfs",
			rtKey: metlinkApiKey, rtHeader: "x-api-key", rtInterval: 5 * time.Second,
			rtVehicles: "https://api.opendata.metlink.org.nz/v1/gtfs-rt/vehiclepositions",
			rtTrips:    "https://api.opendata.metlink.org.nz/v1/gtfs-rt/tripupdates",
			rtAlerts:   "https://api.opendata.metlink.org.nz/v1/gtfs-rt/servicealerts",
		},
		{
			name: "christ", group: christchurchApi,
			gtfsURL: "https://apis.metroinfo.co.nz/rti/gtfs/v1/gtfs.zip", dbName: "christgtfs",
			gtfsKey: gtfs.ApiKey{Header: "Ocp-Apim-Subscription-Key", Value: christchurchApiKey},
			rtKey:   christchurchApiKey, rtHeader: "Ocp-Apim-Subscription-Key", rtInterval: 20 * time.Second,
			rtVehicles: "https://apis.metroinfo.co.nz/rti/gtfsrt/v1/vehicle-positions.pb",
			rtTrips:    "https://apis.metroinfo.co.nz/rti/gtfsrt/v1/trip-updates.pb",
			rtAlerts:   "https://apis.metroinfo.co.nz/rti/gtfsrt/v1/service-alerts.pb",
		},
		{
			name: "seq", group: seqAPI,
			gtfsURL: "https://gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip", dbName: "seqGTFS", tz: aestZone,
			gtfsKey: gtfs.ApiKey{Header: "", Value: ""}, rtKey: "", rtHeader: "", rtInterval: 15 * time.Second,
			rtVehicles: "https://gtfsrt.api.translink.com.au/api/realtime/SEQ/VehiclePositions", rtTrips: "https://gtfsrt.api.translink.com.au/api/realtime/SEQ/TripUpdates", rtAlerts: "https://gtfsrt.api.translink.com.au/api/realtime/SEQ/alerts",
		},
		{
			name: "otago", group: e.Group("/otago"),
			gtfsURL: "https://www.orc.govt.nz/transit/google_transit.zip", dbName: "otagoGTFS",
			// No realtime feeds - leaving the rt URLs empty runs it timetable-only.
		},
	}

	for _, r := range regions {
		r.rtInterval = realtimeInterval(r.name, r.rtInterval)
	}

	// The regions are independent (separate DB files, separate route
	// groups) - build each region's GTFS DB + realtime client in parallel, so
	// startup is bounded by the slowest single region rather than their sum.
	// Concurrency is capped at 2 so that a cold start where every DB needs
	// a full rebuild (each buffering a GTFS zip) stays within the memory limit.
	var wg sync.WaitGroup
	sem := make(chan struct{}, 2)
	for _, r := range regions {
		wg.Add(1)
		go func(r *region) {
			defer wg.Done()
			sem <- struct{}{}
			defer func() { <-sem }()
			data, err := gtfs.New(r.gtfsURL, r.gtfsKey, r.dbName, r.timeZone(), "hi@suddsy.dev")
			if err != nil {
				fmt.Printf("Error loading %s gtfs db: %v\n", r.name, err)
			}
			r.gtfs = data
			var client rt.Realtime
			switch {
			case r.rtCombined != "":
				client, err = rt.NewCombinedClient(r.rtKey, r.rtHeader, r.rtInterval, r.rtCombined, *r.timeZone())
			case r.rtVehicles == "" && r.rtTrips == "" && r.rtAlerts == "":
				// No GTFS-RT published (e.g. Otago) - timetable only.
				client = rt.NewDisabledClient(*r.timeZone())
			default:
				client, err = rt.NewClient(r.rtKey, r.rtHeader, r.rtInterval, r.rtVehicles, r.rtTrips, r.rtAlerts, *r.timeZone())
			}
			if err != nil {
				r.rtErr = err
				return
			}
			r.rt = client
			// Warm this region's DB-backed caches here too - it's the other
			// heavy synchronous step and, like gtfs.New, only touches this
			// region's own SQLite file.
			r.caches = caches.CreateCaches(data)
			// Keep the journey planner's day schedule built in the background
			// so no plan request pays the ~2 s build.
			data.EnableJourneyPlannerWarmup()
		}(r)
	}
	wg.Wait()

	// Route registration touches shared echo state, so it runs serially after
	// the parallel per-region build + cache warm-up.
	for _, r := range regions {
		if r.rtErr != nil {
			panic(r.rtErr)
		}
		providers.SetupProvider(r.group, r.gtfs, r.rt, r.name, r.dbName, r.timeZone(), r.caches)
	}
	var httpAddr string
	flag.StringVar(&httpAddr, "http", "0.0.0.0:8090", "HTTP server address (IP:Port)")

	// Parse command line flags
	flag.Parse()

	// Split the address into IP and port
	httpParts := strings.Split(httpAddr, ":")
	if len(httpParts) != 2 {
		log.Fatal("Invalid --http address format. Use IP:PORT")
	}

	var port = httpParts[1]

	ip := httpParts[0] // Extract the IP address

	portEnv, found := os.LookupEnv("port")
	if found {
		port = portEnv
	}

	// Start server using the extracted IP and port
	fmt.Println("Server is running on: http://" + ip + ":" + port + "/")
	s := http.Server{
		Addr:              ip + ":" + port,
		Handler:           e,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       30 * time.Second,
		IdleTimeout:       120 * time.Second,
	}
	if err := s.ListenAndServe(); err != http.ErrServerClosed {
		log.Fatal(err)
	}
}

// realtimeInterval is the shortest time between requests to a region's
// realtime feeds: RT_INTERVAL_<REGION> (e.g. RT_INTERVAL_WEL=15s) or def.
// Feeds are only fetched when a job or request wants them. AT's default is as
// low as its weekly quota allows.
func realtimeInterval(region string, def time.Duration) time.Duration {
	name := "RT_INTERVAL_" + strings.ToUpper(region)
	v := os.Getenv(name)
	if v == "" {
		return def
	}
	d, err := time.ParseDuration(v)
	if err != nil || d < time.Second {
		log.Printf("ignoring %s=%q: want a duration of at least 1s, e.g. 15s", name, v)
		return def
	}
	return d
}

// trustedProxyOptions trusts loopback, link-local and private ranges (the
// Docker bridge / a local reverse proxy) plus any CIDRs in TRUSTED_PROXIES
// (comma separated) - set that if the proxy in front of the API connects from
// a public or CGNAT address (e.g. Tailscale's 100.64.0.0/10).
func trustedProxyOptions() []echo.TrustOption {
	opts := []echo.TrustOption{echo.TrustLoopback(true), echo.TrustLinkLocal(true), echo.TrustPrivateNet(true)}
	for _, cidr := range strings.Split(os.Getenv("TRUSTED_PROXIES"), ",") {
		if cidr = strings.TrimSpace(cidr); cidr == "" {
			continue
		}
		_, ipNet, err := net.ParseCIDR(cidr)
		if err != nil {
			log.Fatalf("invalid TRUSTED_PROXIES entry %q: %v", cidr, err)
		}
		opts = append(opts, echo.TrustIPRange(ipNet))
	}
	return opts
}

// getWorkDir is where logs/ and the notification DB live: DATA_DIR when set
// (the Docker image points it at its one /data volume), else beside the binary.
func getWorkDir() string {
	if dir := os.Getenv("DATA_DIR"); dir != "" {
		return dir
	}
	ex, err := os.Executable()
	if err != nil {
		panic(err)
	}

	dir := filepath.Dir(ex)

	if strings.Contains(dir, "go-build") {
		return "."
	}
	return filepath.Dir(ex)
}
