CREATE TYPE manchester_classification AS ENUM('RED', 'ORANGE', 'YELLOW', 'GREEN', 'BLUE');

CREATE TYPE start_classification AS ENUM('RED', 'YELLOW', 'GREEN', 'BLACK');


CREATE TABLE medical_cares(
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE RESTRICT,
    professional_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

    location VARCHAR(100) NOT NULL,

    blood_pressure VARCHAR(20),
    heart_rate INTEGER,
    respiratory_rate INTEGER,
    o2_sat  DECIMAL(5,2),
    temperature DECIMAL(4,2),
    glasgow_scale INTEGER,
    mts_classification manchester_classification,
    start_classification start_classification,
    description TEXT,

    created_at TIMESTAMPTZ NOT NULL,
    sync_id UUID NOT NULL UNIQUE
);