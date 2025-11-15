from flask import Blueprint, jsonify, request
import pandas as pd
from functools import lru_cache
from typing import Dict, Tuple

from utils.data_loader import load_csv

trend_bp = Blueprint("trend", __name__)

_FILTERED_TREND_CACHE: Dict[Tuple[str, str, str], dict] = {}


@lru_cache(maxsize=1)
def _merged_trend_df() -> pd.DataFrame:
    df = load_csv("Final_Merged_Data.csv").rename(
        columns={"class": "class_id", "student_ID": "student_id", "title_ID": "title_id"}
    )
    df["datetime"] = pd.to_datetime(df["datetime"], errors="coerce")
    df = df.dropna(subset=["datetime"])
    df["class_id"] = df["class_id"].astype(str)
    df["student_id"] = df["student_id"].astype(str)
    df["title_id"] = df["title_id"].astype(str)
    df["major"] = df["major"].fillna("未知").astype(str)
    df["knowledge"] = df["knowledge"].fillna("未知")
    df["week"] = df["datetime"].dt.to_period("W").apply(lambda p: p.start_time.strftime("%Y-%m-%d"))
    df["week_number"] = df["datetime"].dt.isocalendar().week.astype(int)
    df["score"] = pd.to_numeric(df["score"], errors="coerce").fillna(0)
    df["fullscore"] = pd.to_numeric(df["fullscore"], errors="coerce").replace(0, pd.NA)
    df["score_rate"] = (df["score"] / df["fullscore"]).fillna(0)
    df["fullscore"] = df["fullscore"].fillna(0)
    return df


def _clear_trend_caches():
    _merged_trend_df.cache_clear()
    _FILTERED_TREND_CACHE.clear()


def _filtered_trend_payload(week: str | None, class_id: str | None, major: str | None) -> dict:
    cache_key = (str(week or "all"), str(class_id or "all"), str(major or "all"))
    if cache_key in _FILTERED_TREND_CACHE:
        return _FILTERED_TREND_CACHE[cache_key]

    df = _merged_trend_df()
    subset = df

    if class_id and class_id != "all":
        subset = subset[subset["class_id"] == str(class_id)]
    if major and major != "all":
        subset = subset[subset["major"] == str(major)]

    if week and week != "all":
        if week.isdigit():
            subset = subset[subset["week_number"] == int(week)]
        else:
            subset = subset[subset["week"] == week]

    if subset.empty:
        payload = {
            "trend": [],
            "class_trend": [],
            "knowledge_heatmap": [],
        }
        _FILTERED_TREND_CACHE[cache_key] = payload
        return payload

    weekly = (
        subset.groupby("week")
        .agg(
            avg_score=("score", "mean"),
            submissions=("title_id", "count"),
            active_students=("student_id", "nunique"),
        )
        .reset_index()
        .sort_values("week")
    )

    class_trend = (
        subset.groupby(["class_id", "week"])
        .agg(
            avg_score=("score", "mean"),
            submissions=("title_id", "count"),
        )
        .reset_index()
        .sort_values(["class_id", "week"])
    )

    heatmap = (
        subset.groupby(["week", "knowledge"])
        .agg(
            avg_score=("score_rate", "mean"),
            submissions=("title_id", "count"),
        )
        .reset_index()
        .sort_values(["knowledge", "week"])
    )
    heatmap["avg_score"] = (heatmap["avg_score"].fillna(0)).round(4)

    payload = {
        "trend": weekly.to_dict(orient="records"),
        "class_trend": class_trend.to_dict(orient="records"),
        "knowledge_heatmap": heatmap.to_dict(orient="records"),
    }
    _FILTERED_TREND_CACHE[cache_key] = payload
    return payload


@trend_bp.route("/week", methods=["GET"])
def weekly_trend():
    if request.args.get("refresh") == "1":
        _clear_trend_caches()

    week = request.args.get("week")
    class_id = request.args.get("class_id")
    major = request.args.get("major")

    payload = _filtered_trend_payload(week, class_id, major)
    return jsonify(payload)

