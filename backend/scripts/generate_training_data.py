import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services.ml_service import FEATURE_FIELDS
from services.synthetic_data import generate_synthetic_rows

output = Path(__file__).resolve().parent / "synthetic_training_data.csv"
rows = generate_synthetic_rows()
with output.open("w", newline="", encoding="utf-8") as file:
    writer = csv.DictWriter(file, fieldnames=FEATURE_FIELDS)
    writer.writeheader()
    writer.writerows(rows)
print(f"Wrote {len(rows)} rows to {output}")
