CREATE TABLE IF NOT EXISTS custom_domains (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    domain_name VARCHAR(255) NOT NULL UNIQUE,
    verification_status VARCHAR(50) NOT NULL DEFAULT 'Pending DNS',
    verification_token VARCHAR(128),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE custom_domains ADD COLUMN IF NOT EXISTS verification_token VARCHAR(128);
ALTER TABLE custom_domains ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_custom_domains_user ON custom_domains(user_id);

CREATE TABLE IF NOT EXISTS links (
    id UUID PRIMARY KEY,
    short_code VARCHAR(50) NOT NULL,
    destination_url VARCHAR(2048) NOT NULL,
    custom_alias VARCHAR(50),
    title VARCHAR(255),
    user_id UUID NOT NULL,
    custom_domain_id UUID REFERENCES custom_domains(id) ON DELETE SET NULL,
    expiration_date DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_password_protected BOOLEAN NOT NULL DEFAULT FALSE,
    password_hash VARCHAR(255),
    tags JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE links ADD COLUMN IF NOT EXISTS title VARCHAR(255);
ALTER TABLE links DROP CONSTRAINT IF EXISTS links_short_code_key;
ALTER TABLE links DROP CONSTRAINT IF EXISTS links_custom_alias_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_links_default_shortcode
    ON links(short_code)
    WHERE custom_domain_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_links_domain_shortcode
    ON links(custom_domain_id, short_code)
    WHERE custom_domain_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_links_user_created ON links(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS click_events (
    id UUID PRIMARY KEY,
    link_id UUID NOT NULL REFERENCES links(id) ON DELETE CASCADE,
    short_code VARCHAR(50) NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_hash VARCHAR(64) NOT NULL,
    country VARCHAR(100),
    city VARCHAR(100),
    device_type VARCHAR(50),
    browser VARCHAR(50),
    referrer VARCHAR(512),
    user_agent VARCHAR(1024),
    metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_click_events_link_time ON click_events(link_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_click_events_link_country ON click_events(link_id, country);

CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    key_hash VARCHAR(255) NOT NULL UNIQUE,
    key_prefix VARCHAR(32),
    label VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ,
    revoked BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS key_prefix VARCHAR(32);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
