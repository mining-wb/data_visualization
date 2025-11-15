from flask import Blueprint, jsonify, request
import pandas as pd
from threading import Lock

from utils.data_loader import load_csv

student_bp = Blueprint("student", __name__)

_STUDENT_LIST_CACHE = None
_STUDENT_LIST_LOCK = Lock()


def _normalise_student_id(value: str) -> str:
    return str(value).strip()


def _get_student_list() -> list[dict]:
    global _STUDENT_LIST_CACHE
    if _STUDENT_LIST_CACHE is None:
        with _STUDENT_LIST_LOCK:
            if _STUDENT_LIST_CACHE is None:
                features = load_csv("人题数据/stu_features.csv").rename(
                    columns={
                        "student_ID": "student_id",
                        "class": "class_id",
                        "score_bonus": "score",
                        "tc_bonus": "time_control",
                        "mem_bonus": "memory",
                        "explore_bonus": "explore",
                        "enthusiasm_bonus": "enthusiasm",
                        "rank_bonus": "rank",
                    }
                )
                numeric_cols = ["score", "time_control", "memory", "explore", "enthusiasm", "rank"]
                for col in numeric_cols:
                    if col in features.columns:
                        features[col] = features[col].astype(float)

                features["student_id"] = features["student_id"].astype(str)
                features["class_id"] = features["class_id"].astype(str)
                features["major"] = features["major"].fillna("未知")

                _STUDENT_LIST_CACHE = features[
                    [
                        "student_id",
                        "class_id",
                        "major",
                        "score",
                        "time_control",
                        "memory",
                        "explore",
                        "enthusiasm",
                        "rank",
                    ]
                ].drop_duplicates().sort_values(["class_id", "student_id"]).to_dict(orient="records")
    return _STUDENT_LIST_CACHE


@student_bp.route("/", methods=["GET"])
def list_students():
    class_filter = request.args.get("class_id")
    students = _get_student_list()
    if class_filter and class_filter != "all":
        filtered = [item for item in students if item["class_id"] == str(class_filter)]
        return jsonify(filtered)
    return jsonify(students)


@student_bp.route("/<student_id>", methods=["GET"])
def student_detail(student_id: str):
    student_id = _normalise_student_id(student_id)

    features = load_csv("人题数据/stu_features.csv").rename(
        columns={
            "student_ID": "student_id",
            "class": "class_id",
            "score_bonus": "score",
            "tc_bonus": "time_control",
            "mem_bonus": "memory",
            "explore_bonus": "explore",
            "enthusiasm_bonus": "enthusiasm",
            "rank_bonus": "rank",
        }
    )

    profile = features[features["student_id"].astype(str) == student_id]
    if profile.empty:
        return jsonify({"error": "学生不存在"}), 404

    profile_row = profile.iloc[0].to_dict()

    records = load_csv("Final_Merged_Data.csv")
    records = records[records["student_ID"].astype(str) == student_id].copy()

    if records.empty:
        metrics = {
            "avg_score": 0,
            "submit_count": 0,
            "correct_rate": 0,
            "avg_timeconsume": 0,
        }
        weekly_trend = []
        heatmap = []
    else:
        records["datetime"] = pd.to_datetime(records["datetime"], errors="coerce")
        records = records.dropna(subset=["datetime"])

        metrics = {
            "avg_score": round(records["score"].mean(), 2),
            "submit_count": int(records.shape[0]),
            "correct_rate": round(
                float((records["state"] == "Absolutely_Correct").mean()), 3
            ),
            "avg_timeconsume": round(records["timeconsume"].mean(), 2),
        }

        weekly = (
            records.groupby(records["datetime"].dt.to_period("W").apply(lambda p: p.start_time.strftime("%Y-%m-%d")))
            .agg(avg_score=("score", "mean"), submissions=("title_ID", "count"))
            .reset_index()
            .rename(columns={"datetime": "week"})
        )
        weekly_trend = weekly.to_dict(orient="records")

        heatmap_df = (
            records.assign(
                week=records["datetime"].dt.to_period("W").astype(str),
                state_category=records["state"]
            )
            .groupby(["week", "state_category"])
            .size()
            .reset_index(name="count")
        )
        heatmap = heatmap_df.to_dict(orient="records")

    radar_metrics = {
        "score": float(profile_row.get("score", 0)),
        "time_control": float(profile_row.get("time_control", 0)),
        "memory": float(profile_row.get("memory", 0)),
        "explore": float(profile_row.get("explore", 0)),
        "enthusiasm": float(profile_row.get("enthusiasm", 0)),
        "rank": float(profile_row.get("rank", 0)),
    }

    stats_df = load_csv("学生数据/stu_title_stats_df.csv")
    stats_df = stats_df[stats_df["student_ID"].astype(str) == student_id]
    top_titles = (
        stats_df.sort_values("best_score", ascending=False)
        .head(10)
        .rename(columns={"title_ID": "title_id"})
        .to_dict(orient="records")
    )

    response = {
        "profile": profile_row,
        "metrics": metrics,
        "radar": radar_metrics,
        "weekly": weekly_trend,
        "heatmap": heatmap,
        "top_titles": top_titles,
    }
    return jsonify(response)

