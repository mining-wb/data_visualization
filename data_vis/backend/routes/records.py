from datetime import datetime
from flask import Blueprint, jsonify, request
import pandas as pd

from utils.data_loader import load_csv

records_bp = Blueprint("records", __name__)


@records_bp.route("/", methods=["GET"])
def query_records():
    student_id = request.args.get("student_id")
    title_id = request.args.get("title_id")
    class_id = request.args.get("class_id")
    start_time = request.args.get("start_time")
    end_time = request.args.get("end_time")
    limit = int(request.args.get("limit", 200))

    df = load_csv("data_submitRecords.csv").rename(
        columns={"student_ID": "student_id", "title_ID": "title_id"}
    )

    if student_id:
        df = df[df["student_id"].astype(str) == str(student_id)]
    if title_id:
        df = df[df["title_id"].astype(str) == str(title_id)]
    if class_id and "class" in df.columns:
        df = df[df["class"].astype(str) == str(class_id)]

    if start_time:
        start_dt = pd.to_datetime(start_time, errors="coerce")
        if pd.notna(start_dt):
            df = df[pd.to_datetime(df["datetime"], errors="coerce") >= start_dt]
    if end_time:
        end_dt = pd.to_datetime(end_time, errors="coerce")
        if pd.notna(end_dt):
            df = df[pd.to_datetime(df["datetime"], errors="coerce") <= end_dt]

    df = df.sort_values("datetime", ascending=False)

    return jsonify(df.head(limit).to_dict(orient="records"))

