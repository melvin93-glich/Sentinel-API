from flask import Blueprint, current_app, g, jsonify, request

from middleware import require_user
from models import serialize_document
from services.security import api_key_matches, parse_api_key
from services.simulation import SCENARIOS, get_simulation_manager

simulator_bp = Blueprint("simulator", __name__, url_prefix="/api/simulations")


@simulator_bp.get("/scenarios")
@require_user
def scenarios():
    return jsonify({"scenarios": [{"id": scenario_id, **definition, "routes": None} for scenario_id, definition in SCENARIOS.items()]})


@simulator_bp.get("")
@require_user
def list_simulations():
    records = get_simulation_manager().list_runs(str(g.user["_id"]))
    return jsonify({"simulations": [serialize_document(record) for record in records]})


@simulator_bp.post("/start")
@require_user
def start_simulation():
    payload = request.get_json(silent=True) or {}
    api_key = str(payload.get("api_key", ""))
    parsed = parse_api_key(api_key)
    if parsed is None:
        return jsonify({"error": "invalid_api_key", "message": "A valid API key is required to run a simulation."}), 400
    prefix, secret = parsed
    owner_id = str(g.user["_id"])
    client = current_app.extensions["mongo"].db.api_clients.find_one({"key_prefix": prefix, "owner_id": owner_id, "status": "active"})
    config = current_app.extensions["sentinel_config"]
    if client is None or not api_key_matches(client["key_hash"], secret, config.api_key_pepper):
        return jsonify({"error": "invalid_api_key"}), 401
    try:
        started = get_simulation_manager().start(owner_id, str(client["_id"]), api_key, str(payload.get("scenario", "")), int(payload.get("intensity", 3)))
    except (TypeError, ValueError) as error:
        return jsonify({"error": "invalid_simulation", "message": str(error)}), 400
    return jsonify({"simulation": started}), 202


@simulator_bp.post("/<simulation_id>/stop")
@require_user
def stop_simulation(simulation_id: str):
    if not get_simulation_manager().stop(simulation_id, str(g.user["_id"])):
        return jsonify({"error": "simulation_not_found"}), 404
    return jsonify({"simulation_id": simulation_id, "status": "stopping"}), 202
