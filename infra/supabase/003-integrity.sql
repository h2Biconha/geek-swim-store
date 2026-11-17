-- Additive migration. Existing rows are validated; inconsistent data aborts the transaction.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $migration$
DECLARE rule record;
BEGIN
  FOR rule IN SELECT * FROM (VALUES
    ('reservations', 'reservations_owner_unique', 'UNIQUE (id, customer_id)'),
    ('sessions', 'sessions_customer_fk', 'FOREIGN KEY (customer_id) REFERENCES geekswim.customers(id) ON DELETE CASCADE'),
    ('admin_sessions', 'admin_sessions_admin_fk', 'FOREIGN KEY (admin_id) REFERENCES geekswim.admin_accounts(id) ON DELETE CASCADE'),
    ('reservations', 'reservations_customer_fk', 'FOREIGN KEY (customer_id) REFERENCES geekswim.customers(id)'),
    ('oauth_identities', 'oauth_identities_customer_fk', 'FOREIGN KEY (customer_id) REFERENCES geekswim.customers(id) ON DELETE CASCADE'),
    ('password_resets', 'password_resets_customer_fk', 'FOREIGN KEY (customer_id) REFERENCES geekswim.customers(id) ON DELETE CASCADE'),
    ('pix_quotes', 'pix_quotes_owner_fk', 'FOREIGN KEY (reservation_id, customer_id) REFERENCES geekswim.reservations(id, customer_id)'),
    ('stripe_sessions', 'stripe_sessions_owner_fk', 'FOREIGN KEY (reservation_id, customer_id) REFERENCES geekswim.reservations(id, customer_id)'),
    ('stripe_checkout_intents', 'stripe_intents_owner_fk', 'FOREIGN KEY (reservation_id, customer_id) REFERENCES geekswim.reservations(id, customer_id)'),
    ('checkout_requests', 'checkout_requests_owner_fk', 'FOREIGN KEY (reservation_id, customer_id) REFERENCES geekswim.reservations(id, customer_id)'),
    -- Stock is allocated before the order row inside one transaction. Validate at commit.
    ('order_stock', 'order_stock_order_fk', 'FOREIGN KEY (reservation_id) REFERENCES geekswim.reservations(id) DEFERRABLE INITIALLY DEFERRED'),
    ('order_stock', 'order_stock_product_fk', 'FOREIGN KEY (product_id) REFERENCES geekswim.catalog_products(id)'),
    ('order_audit', 'order_audit_order_fk', 'FOREIGN KEY (order_id) REFERENCES geekswim.reservations(id)'),
    ('order_stock', 'order_stock_valid', 'CHECK (quantity > 0 AND released IN (0, 1))'),
    ('catalog_products', 'catalog_product_valid', 'CHECK (version > 0 AND status IN (''draft'', ''published'', ''archived''))'),
    ('stripe_sessions', 'stripe_session_total_valid', 'CHECK (total_cents > 0 AND currency = ''brl'')'),
    ('stripe_checkout_intents', 'stripe_intent_total_valid', 'CHECK (total_cents > 0)')
  ) AS rules(table_name, constraint_name, definition)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = format('geekswim.%I', rule.table_name)::regclass
        AND conname = rule.constraint_name
    ) THEN
      EXECUTE format('ALTER TABLE geekswim.%I ADD CONSTRAINT %I %s',
        rule.table_name, rule.constraint_name, rule.definition);
    END IF;
  END LOOP;
END
$migration$;

CREATE INDEX IF NOT EXISTS reservations_customer_created ON geekswim.reservations(customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS sessions_customer ON geekswim.sessions(customer_id);
CREATE INDEX IF NOT EXISTS sessions_expiry ON geekswim.sessions(expires_at);
CREATE INDEX IF NOT EXISTS admin_sessions_owner ON geekswim.admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS checkout_requests_order ON geekswim.checkout_requests(reservation_id);
CREATE INDEX IF NOT EXISTS order_audit_order ON geekswim.order_audit(order_id, created_at);
CREATE INDEX IF NOT EXISTS password_resets_customer ON geekswim.password_resets(customer_id);
COMMIT;
