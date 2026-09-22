from flask import Blueprint, current_app, g, jsonify, request

from middleware import require_user
from services.gateway import get_gateway
from services.ml_service import FEATURE_FIELDS
from services.synthetic_data import generate_synthetic_rows

from models import serialize_document

ml_bp = Blueprint("ml", __name__, url_prefix="/api/ml")


@ml_bp.get("/status")
@require_user
def model_status():
    return jsonify(get_gateway().ml.status(str(g.user["_id"])))


@ml_bp.post("/train")
@require_user
def train_model():
    payload = request.get_json(silent=True) or {}
    source = payload.get("source", "traffic")
    if source == "synthetic":
        rows = generate_synthetic_rows(count=400)
    elif source == "traffic":
        rows = list(current_app.extensions["mongo"].db.requests.find({"owner_id": str(g.user["_id"])}, {"_id": 0, "features": 1}).sort("timestamp", -1).limit(5000))
        rows = [record.get("features", {}) for record in rows]
    else:
        return jsonify({"error": "invalid_source", "message": "Training source must be traffic or synthetic."}), 400
    try:
        metadata = get_gateway().ml.train(str(g.user["_id"]), rows)
    except ValueError as error:
        return jsonify({"error": "training_data_insufficient", "message": str(error)}), 422
    get_gateway().log_audit(str(g.user["_id"]), "ml_model.trained", "isolation_forest", {"source": source, "sample_count": len(rows)})
    return jsonify({"model": serialize_document(metadata)}), 201


