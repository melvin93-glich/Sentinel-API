from .auth_routes import auth_bp
from .client_routes import clients_bp
from .dashboard_routes import dashboard_bp
from .demo_routes import demo_bp
from .simulator_routes import simulator_bp
from .ml_routes import ml_bp


def register_blueprints(app):
    for blueprint in (auth_bp, clients_bp, dashboard_bp, demo_bp, simulator_bp, ml_bp):
        app.register_blueprint(blueprint)
