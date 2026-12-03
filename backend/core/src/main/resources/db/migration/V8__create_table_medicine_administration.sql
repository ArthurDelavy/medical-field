CREATE TABLE medical_care_medicines (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    medical_care_id INTEGER REFERENCES medical_cares(id),
    medicine_id INTEGER REFERENCES medicines(id),
    dosage VARCHAR(255),
    notes VARCHAR(255)
);