-- Payment Gateway Foundation Schema

-- Payment Providers Table
CREATE TABLE IF NOT EXISTS payment_providers (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_production BOOLEAN NOT NULL DEFAULT false,
  api_key_public TEXT,
  api_key_secret TEXT,
  webhook_secret TEXT,
  webhook_url TEXT,
  supported_methods TEXT,
  supported_currencies TEXT,
  min_amount INTEGER DEFAULT 100,
  max_amount INTEGER DEFAULT 10000000,
  fee_percentage REAL DEFAULT 0,
  fixed_fee INTEGER DEFAULT 0,
  retry_attempts INTEGER DEFAULT 3,
  retry_delay_seconds INTEGER DEFAULT 300,
  timeout_seconds INTEGER DEFAULT 30,
  metadata TEXT,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_providers_provider_idx ON payment_providers(provider);
CREATE INDEX payment_providers_active_idx ON payment_providers(is_active);

-- Payment Transactions Table
CREATE TABLE IF NOT EXISTS payment_transactions (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  business_id TEXT,
  provider_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  payment_method_type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'MMK',
  status TEXT NOT NULL DEFAULT 'pending',
  external_transaction_id TEXT,
  external_reference TEXT,
  description TEXT,
  metadata TEXT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_transactions_order_id_idx ON payment_transactions(order_id);
CREATE INDEX payment_transactions_user_id_idx ON payment_transactions(user_id);
CREATE INDEX payment_transactions_provider_idx ON payment_transactions(provider);
CREATE INDEX payment_transactions_status_idx ON payment_transactions(status);
CREATE INDEX payment_transactions_external_id_idx ON payment_transactions(external_transaction_id);
CREATE INDEX payment_transactions_idempotency_idx ON payment_transactions(idempotency_key);

-- Payment Attempts Table
CREATE TABLE IF NOT EXISTS payment_attempts (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  attempt_number INTEGER NOT NULL,
  status TEXT NOT NULL,
  error_code TEXT,
  error_message TEXT,
  response_data TEXT,
  request_data TEXT,
  processing_time_ms INTEGER,
  next_retry_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_attempts_transaction_id_idx ON payment_attempts(transaction_id);
CREATE INDEX payment_attempts_status_idx ON payment_attempts(status);

-- Payment Callbacks Table
CREATE TABLE IF NOT EXISTS payment_callbacks (
  id TEXT PRIMARY KEY,
  transaction_id TEXT,
  provider_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  callback_type TEXT NOT NULL,
  external_event_id TEXT UNIQUE,
  raw_payload TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  verification_error TEXT,
  is_processed BOOLEAN NOT NULL DEFAULT false,
  processed_at TIMESTAMP,
  process_error TEXT,
  created_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_callbacks_transaction_id_idx ON payment_callbacks(transaction_id);
CREATE INDEX payment_callbacks_provider_idx ON payment_callbacks(provider);
CREATE INDEX payment_callbacks_external_event_idx ON payment_callbacks(external_event_id);
CREATE INDEX payment_callbacks_verified_idx ON payment_callbacks(is_verified);

-- Payment Refunds Table
CREATE TABLE IF NOT EXISTS payment_refunds (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'MMK',
  status TEXT NOT NULL DEFAULT 'pending',
  reason TEXT NOT NULL,
  external_refund_id TEXT,
  external_reference TEXT,
  metadata TEXT,
  requested_at TIMESTAMP NOT NULL,
  processed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_refunds_transaction_id_idx ON payment_refunds(transaction_id);
CREATE INDEX payment_refunds_order_id_idx ON payment_refunds(order_id);
CREATE INDEX payment_refunds_user_id_idx ON payment_refunds(user_id);
CREATE INDEX payment_refunds_status_idx ON payment_refunds(status);
CREATE INDEX payment_refunds_external_id_idx ON payment_refunds(external_refund_id);

-- Payment Disputes Table
CREATE TABLE IF NOT EXISTS payment_disputes (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  external_dispute_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'open',
  reason TEXT NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'MMK',
  evidence TEXT,
  merchant_response TEXT,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  resolved_at TIMESTAMP
);

CREATE INDEX payment_disputes_transaction_id_idx ON payment_disputes(transaction_id);
CREATE INDEX payment_disputes_order_id_idx ON payment_disputes(order_id);
CREATE INDEX payment_disputes_user_id_idx ON payment_disputes(user_id);
CREATE INDEX payment_disputes_status_idx ON payment_disputes(status);
CREATE INDEX payment_disputes_external_id_idx ON payment_disputes(external_dispute_id);

-- Payment Webhooks Table
CREATE TABLE IF NOT EXISTS payment_webhooks (
  id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  events TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  secret TEXT NOT NULL,
  last_event_at TIMESTAMP,
  failure_count INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL,
  updated_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_webhooks_provider_idx ON payment_webhooks(provider);
CREATE INDEX payment_webhooks_active_idx ON payment_webhooks(is_active);

-- Payment Audit Logs Table
CREATE TABLE IF NOT EXISTS payment_audit_logs (
  id TEXT PRIMARY KEY,
  transaction_id TEXT,
  refund_id TEXT,
  dispute_id TEXT,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  actor_id TEXT,
  details TEXT,
  severity TEXT NOT NULL DEFAULT 'info',
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP NOT NULL
);

CREATE INDEX payment_audit_logs_transaction_id_idx ON payment_audit_logs(transaction_id);
CREATE INDEX payment_audit_logs_action_idx ON payment_audit_logs(action);
CREATE INDEX payment_audit_logs_created_at_idx ON payment_audit_logs(created_at);
