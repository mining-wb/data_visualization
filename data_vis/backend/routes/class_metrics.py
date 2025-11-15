from functools import lru_cache

from flask import Blueprint, jsonify, request
import pandas as pd

from utils.data_loader import load_csv

class_bp = Blueprint("class_metrics", __name__)
DATA_FILE = "Final_Merged_Data.csv"


@lru_cache(maxsize=1)
def _prepared_dataset() -> pd.DataFrame:
    df = load_csv(DATA_FILE).copy()
    df = df.rename(columns={"class": "class_id", "student_ID": "student_id", "title_ID": "title_id"})
    df["datetime"] = pd.to_datetime(df["datetime"], errors="coerce")
    df = df.dropna(subset=["datetime"])
    df["class_id"] = df["class_id"].astype(str)
    df["student_id"] = df["student_id"].astype(str)
    return df


@lru_cache(maxsize=1)
def _metrics_snapshot():
    df = _prepared_dataset()

    performance = (
        df.groupby("class_id")
        .agg(
            avg_score=("score", "mean"),
            submit_count=("title_id", "count"),
            unique_students=("student_id", "nunique"),
            error_rate=("state", lambda s: float((s != "Absolutely_Correct").mean())),
        )
        .reset_index()
    )

    hourly = (
        df.assign(hour=df["datetime"].dt.hour)
        .groupby(["class_id", "hour"])
        .size()
        .reset_index(name="count")
    )

    knowledge = (
        df.assign(knowledge=df["knowledge"].fillna("未知"))
        .groupby(["class_id", "knowledge"])
        .size()
        .reset_index(name="count")
    )

    classes_records = performance.to_dict(orient="records")
    hourly_records = hourly.to_dict(orient="records")
    knowledge_records = knowledge.to_dict(orient="records")

    class_lookup = {row["class_id"]: row for row in classes_records}
    hourly_lookup = {}
    for row in hourly_records:
        hourly_lookup.setdefault(row["class_id"], []).append(row)
    knowledge_lookup = {}
    for row in knowledge_records:
        knowledge_lookup.setdefault(row["class_id"], []).append(row)

    return {
        "classes": classes_records,
        "hourly_activity": hourly_records,
        "knowledge_distribution": knowledge_records,
        "class_lookup": class_lookup,
        "hourly_lookup": hourly_lookup,
        "knowledge_lookup": knowledge_lookup,
    }


def _refresh_caches():
    _metrics_snapshot.cache_clear()
    _prepared_dataset.cache_clear()
    load_csv.cache_clear()


@class_bp.route("/", methods=["GET"])
def class_summary():
    class_id = request.args.get("class_id")
    if request.args.get("refresh") == "1":
        _refresh_caches()

    snapshot = _metrics_snapshot()

    if class_id:
        key = str(class_id)
        classes = []
        if key in snapshot["class_lookup"]:
            classes = [dict(snapshot["class_lookup"][key])]
        hourly = [dict(item) for item in snapshot["hourly_lookup"].get(key, [])]
        knowledge = [dict(item) for item in snapshot["knowledge_lookup"].get(key, [])]
    else:
        classes = [dict(item) for item in snapshot["classes"]]
        hourly = [dict(item) for item in snapshot["hourly_activity"]]
        knowledge = [dict(item) for item in snapshot["knowledge_distribution"]]

    return jsonify(
        {
            "classes": classes,
            "hourly_activity": hourly,
            "knowledge_distribution": knowledge,
        }
    )