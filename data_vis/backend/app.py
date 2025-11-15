from flask import Flask
from flask_cors import CORS

from routes.student import student_bp
from routes.class_metrics import class_bp
from routes.title import title_bp
from routes.trend import trend_bp
from routes.records import records_bp
from routes.cluster import cluster_bp


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)

    app.register_blueprint(student_bp, url_prefix="/api/student")
    app.register_blueprint(class_bp, url_prefix="/api/class")
    app.register_blueprint(title_bp, url_prefix="/api/title")
    app.register_blueprint(trend_bp, url_prefix="/api/trend")
    app.register_blueprint(records_bp, url_prefix="/api/records")
    app.register_blueprint(cluster_bp, url_prefix="/api/cluster")

    @app.route("/api/health")
    def health_check():
        return {"status": "ok"}

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)

