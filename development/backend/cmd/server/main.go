package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/ilhamarifinxyz1/kmerch-backend/internal/config"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/database"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/handler"
	appmw "github.com/ilhamarifinxyz1/kmerch-backend/internal/middleware"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/repository"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/service"
	"github.com/ilhamarifinxyz1/kmerch-backend/internal/worker"
)

func main() {
	cfg := config.Load()

	var db *pgxpool.Pool
	if cfg.DatabaseURL != "" {
		var err error
		db, err = database.Connect(context.Background(), cfg.DatabaseURL)
		if err != nil {
			log.Fatalf("[server] failed to connect to PostgreSQL: %v", err)
		}
		defer db.Close()
		log.Println("[server] connected to PostgreSQL (Supabase)")
	} else {
		log.Println("[server] WARNING: DATABASE_URL is empty — running in health-only mode until configured")
	}

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(30 * time.Second))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{cfg.FrontendURL, "http://localhost:5173", "http://127.0.0.1:5173"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-Requested-With"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	healthHandler := handler.NewHealthHandler(db)
	var catRepo *repository.CatRepository
	var orderRepo *repository.OrderRepository
	var adminRepo *repository.AdminRepository
	if db != nil {
		catRepo = repository.NewCatRepository(db)
		orderRepo = repository.NewOrderRepository(db, catRepo)
		adminRepo = repository.NewAdminRepository(db)
	}
	catHandler := handler.NewCatHandler(catRepo)
	midtransSvc := service.NewMidtransService(cfg)
	storageSvc := service.NewStorageService(cfg)
	orderHandler := handler.NewOrderHandler(orderRepo, midtransSvc)
	adminHandler := handler.NewAdminHandler(adminRepo, catRepo, storageSvc, cfg.JWTSecret)

	workerCtx, workerCancel := context.WithCancel(context.Background())
	defer workerCancel()
	worker.StartExpiryWorker(workerCtx, orderRepo)

	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/health", healthHandler.Check)
		api.Get("/cats", catHandler.ListCats)
		api.Get("/cats/{idOrSlug}", catHandler.GetCatDetail)
		api.Get("/store-info", catHandler.GetStoreInfo)

		api.Post("/orders", orderHandler.CreateOrder)
		api.Get("/orders/{orderCode}", orderHandler.GetOrderByCode)
		api.Post("/orders/{orderCode}/mock-pay", orderHandler.MockPay)
		api.Post("/webhooks/midtrans", orderHandler.MidtransWebhook)

		// Admin Auth & Protected Dashboard Routes
		api.Post("/admin/login", adminHandler.Login)
		api.Route("/admin", func(adm chi.Router) {
			adm.Use(appmw.RequireAdmin(cfg.JWTSecret))
			adm.Get("/dashboard", adminHandler.Dashboard)
			adm.Get("/cats", adminHandler.ListCats)
			adm.Post("/cats", adminHandler.CreateCat)
			adm.Put("/cats/{id}", adminHandler.UpdateCat)
			adm.Delete("/cats/{id}", adminHandler.DeleteCat)
			adm.Post("/upload", adminHandler.UploadPhoto)
			adm.Get("/orders", adminHandler.ListOrders)
			adm.Patch("/orders/{id}/pickup", adminHandler.ConfirmPickup)
			adm.Patch("/orders/{id}/cancel", adminHandler.CancelOrder)
			adm.Put("/store-info", adminHandler.UpdateStoreInfo)
		})
	})

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           r,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("[server] KMerch API listening on http://localhost:%s (env=%s)", cfg.Port, cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("[server] listen error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("[server] shutting down gracefully...")
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("[server] shutdown error: %v", err)
	}
}
