COMPOSE ?= docker compose

.PHONY: up down build logs ps backend-shell frontend-shell ingest clean

up:
	$(COMPOSE) up --build

down:
	$(COMPOSE) down

build:
	$(COMPOSE) build

logs:
	$(COMPOSE) logs -f

ps:
	$(COMPOSE) ps

backend-shell:
	$(COMPOSE) exec backend sh

frontend-shell:
	$(COMPOSE) exec frontend sh

ingest:
	$(COMPOSE) run --rm backend python -m scripts.ingest_dataset

clean:
	$(COMPOSE) down -v
