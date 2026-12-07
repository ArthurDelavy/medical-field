CREATE TABLE logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_identity VARCHAR(255),
    ip_address VARCHAR(255),
    route VARCHAR(255),
    method VARCHAR(255),
    status_code INTEGER,
    timestamp TIMESTAMPTZ,
    duration_ms BIGINT
);