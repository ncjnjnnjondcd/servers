# Expense Tracker — Microservices & Observability

Мікросервісна система обліку витрат на базі **NestJS**, **PostgreSQL 16**, **TypeORM**, **gRPC (HTTP/2)**, **JSON-RPC 2.0**, **JWT + Argon2id (RBAC)** та стеку спостережуваності **CNCF OpenTelemetry** (**OTel Collector**, **Jaeger**, **Prometheus**, **Grafana**).

## Архітектура

- **User Service** (`apps/user-service`) — HTTP `:3001` та gRPC `:50051`, власна БД `user_db`:
  - Реєстрація (`POST /register`) з хешуванням паролів **Argon2id** та роллю за замовчуванням `user`.
  - Вхід (`POST /login`) з видачею **Access JWT** (`sub`, `name`, `role`).
  - RBAC-керування користувачами (`GET /users`, `GET /user/:id`, `PATCH /user/:id/role`, `DELETE /user/:id`).
  - gRPC-сервер `AuthService` (`proto/auth.proto`) з методами `ValidateToken` та `ValidateUser` і перехоплювачем авторизації `GrpcRbacInterceptor`.
- **Expense Service** (`apps/expense-service`) — HTTP `:3000`, власна БД `expense_db`:
  - REST API для сутностей `Currency`, `Category` (персональні та глобальні) та `Record`.
  - Синхронна перевірка користувача та валюти за замовчуванням через gRPC `AuthService.ValidateUser` з передачею JWT і **W3C Trace Context** (`traceparent`) у gRPC `Metadata`.
  - Публічний інтерфейс **JSON-RPC 2.0** (`POST /rpc`) з підтримкою поодиноких (**single**) та пакетних (**batch**) запитів.

## Стек спостережуваності (Observability)

- **Distributed Tracing**: Обидва сервіси інструментовані OpenTelemetry SDK (`libs/observability/src/telemetry.ts`). Контекст `trace_id` передається через HTTP та gRPC Metadata до **OTel Collector** (`:4317`) і візуалізується у **Jaeger UI** (`http://localhost:16686`).
- **Metrics**: Кастомні метрики (`expenses_created_total`, `expense_amount_histogram`, `auth_registrations_total`, `auth_logins_total`, `grpc_validate_user_total`, `http_request_duration_ms`) експортуються через OTel Collector (`:8889`) у **Prometheus** (`http://localhost:9090`).
- **Structured JSON Logging**: `JsonOtelLogger` (`libs/observability/src/json-logger.ts`) автоматично додає `trace_id` та `span_id` до кожного JSON-логу.
- **Grafana Provisioning**: Дашборд `monitoring/grafana/dashboards/expense-tracker-observability.json` та джерела даних (Prometheus + Jaeger) розгортаються автоматично при запуску **Grafana** (`http://localhost:3002`, логін/пароль `admin`/`admin`).

## Запуск у Docker Compose

```bash
docker compose up --build
```

| Сервіс            | Порт / URL                                  | Призначення                            |
| `expense-service` | `http://localhost:3000`                     | REST API та JSON-RPC 2.0 (`POST /rpc`) |
| `user-service`    | `http://localhost:3001` / `localhost:50051` | Auth, Users REST та gRPC Server        |
| `jaeger`          | `http://localhost:16686`                    | Jaeger UI (трасування Spans)           |
| `prometheus`      | `http://localhost:9090`                     | Збір та запити метрик                  |
| `grafana`         | `http://localhost:3002`                     | Дашборди спостережуваності             |

## Локальні команди

```bash
npm install
npm run build
npm test
npm run test:e2e
npm run lint
```

## Тестування в Bruno

Колекція OpenCollection YAML знаходиться в директорії `bruno_collection/` і містить запити для **REST**, **JSON-RPC 2.0** (single та batch) і **gRPC** (`proto/auth.proto`) із середовищем `local`.
