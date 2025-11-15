from flask import Blueprint, jsonify, request
import pandas as pd
from functools import lru_cache
from typing import Dict, List, Tuple

from utils.data_loader import load_csv

title_bp = Blueprint("title", __name__)

_FILTERED_TITLE_CACHE: Dict[Tuple[str, str], List[dict]] = {}


def parse_knowledge(raw):
    if pd.isna(raw):
        return ["未知"]
    tokens = str(raw).replace(";", " ").replace(",", " ").split()
    cleaned = [token.strip() for token in tokens if token.strip()]
    return cleaned or ["未知"]


@lru_cache(maxsize=1)
def _titles_df() -> pd.DataFrame:
    titles = load_csv("题目数据特征/title_view_data.csv").rename(
        columns={
            "title_ID": "title_id",
            "t_mean_scorerate": "avg_score_rate",
            "difficulty_index": "difficulty",
            "difficulty_level": "difficulty_level",
        }
    )

    titles = titles[
        [
            "title_id",
            "fullscore",
            "knowledge",
            "sub_knowledge",
            "avg_score_rate",
            "difficulty",
            "difficulty_level",
            "t_mean_tc",
            "norm_sbmnum",
        ]
    ].copy()

    numeric_cols = ["avg_score_rate", "difficulty", "t_mean_tc", "norm_sbmnum"]
    for col in numeric_cols:
        if col in titles.columns:
            titles[col] = pd.to_numeric(titles[col], errors="coerce").fillna(0)

    titles["avg_score_rate"] = titles["avg_score_rate"].round(4)
    titles["difficulty"] = titles["difficulty"].round(4)
    titles["t_mean_tc"] = titles["t_mean_tc"].round(2)
    titles["norm_sbmnum"] = titles["norm_sbmnum"].round(4)
    titles["knowledge_list"] = titles["knowledge"].apply(parse_knowledge)
    return titles


@lru_cache(maxsize=1)
def _title_record_df() -> pd.DataFrame:
    df = load_csv("Final_Merged_Data.csv").rename(
        columns={
            "class": "class_id",
            "student_ID": "student_id",
            "title_ID": "title_id",
        }
    )
    df["class_id"] = df["class_id"].astype(str)
    df["student_id"] = df["student_id"].astype(str)
    df["title_id"] = df["title_id"].astype(str)
    df["major"] = df["major"].fillna("未知").astype(str)
    df["score"] = pd.to_numeric(df["score"], errors="coerce").fillna(0)
    df["fullscore"] = pd.to_numeric(df["fullscore"], errors="coerce").replace(0, pd.NA)
    df["score_rate"] = (df["score"] / df["fullscore"]).fillna(0)
    df["fullscore"] = df["fullscore"].fillna(0)
    return df


def _clear_title_caches():
    _title_record_df.cache_clear()
    _titles_df.cache_clear()
    _FILTERED_TITLE_CACHE.clear()


def _filtered_title_metrics(class_id: str | None, major: str | None) -> List[dict]:
    cache_key = (str(class_id or "all"), str(major or "all"))
    if cache_key in _FILTERED_TITLE_CACHE:
        return _FILTERED_TITLE_CACHE[cache_key]

    df = _title_record_df()
    subset = df
    if class_id and class_id != "all":
        subset = subset[subset["class_id"] == str(class_id)]
    if major and major != "all":
        subset = subset[subset["major"] == str(major)]

    if subset.empty:
        _FILTERED_TITLE_CACHE[cache_key] = []
        return _FILTERED_TITLE_CACHE[cache_key]

    summary = (
        subset.groupby("title_id")
        .agg(
            submit_count=("title_id", "count"),
            avg_score=("score", "mean"),
            avg_score_rate=("score_rate", "mean"),
        )
        .reset_index()
    )

    max_submit = summary["submit_count"].max() or 1
    summary["avg_score_rate"] = summary["avg_score_rate"].fillna(0).round(4)
    summary["avg_score"] = summary["avg_score"].fillna(0).round(2)
    summary["norm_sbmnum"] = (summary["submit_count"] / max_submit).fillna(0).round(4)

    _FILTERED_TITLE_CACHE[cache_key] = summary.to_dict(orient="records")
    return _FILTERED_TITLE_CACHE[cache_key]


def _build_knowledge_summary(limited: pd.DataFrame) -> list[dict]:
    if limited.empty:
        return _knowledge_summary()
    exploded = limited.explode("knowledge_list")
    if exploded.empty:
        return []
    if "submit_count" not in exploded.columns:
        exploded["submit_count"] = 0
    if "avg_score_rate" not in exploded.columns:
        exploded["avg_score_rate"] = 0
    summary = (
        exploded.groupby("knowledge_list")
        .agg(
            count=("title_id", "count"),
            total_submit=("submit_count", "sum"),
            avg_score_rate=("avg_score_rate", "mean"),
        )
        .reset_index()
        .rename(columns={"knowledge_list": "knowledge"})
    )
    summary["avg_score_rate"] = summary["avg_score_rate"].fillna(0).round(4)
    return summary.to_dict(orient="records")


@lru_cache(maxsize=1)
def _knowledge_summary() -> list[dict]:
    exploded = _titles_df().explode("knowledge_list")
    summary = (
        exploded.groupby("knowledge_list")
        .agg(count=("title_id", "count"), avg_difficulty=("difficulty", "mean"))
        .reset_index()
        .rename(columns={"knowledge_list": "knowledge"})
        .to_dict(orient="records")
    )
    return summary


@title_bp.route("/", methods=["GET"])
def list_titles():
    if request.args.get("refresh") == "1":
        _clear_title_caches()

    limit = int(request.args.get("limit", 40))
    class_id = request.args.get("class_id")
    major = request.args.get("major")

    base_titles = _titles_df()
    metrics = _filtered_title_metrics(class_id, major)

    if metrics:
        metrics_df = pd.DataFrame(metrics)
        merged = metrics_df.merge(base_titles, on="title_id", how="left", suffixes=("_metric", "_base"))

        if "avg_score_rate_metric" in merged.columns:
            merged["avg_score_rate"] = merged["avg_score_rate_metric"].fillna(merged.get("avg_score_rate_base"))
        elif "avg_score_rate_base" in merged.columns:
            merged["avg_score_rate"] = merged["avg_score_rate_base"]
        else:
            merged["avg_score_rate"] = 0.0

        if "norm_sbmnum_metric" in merged.columns:
            merged["norm_sbmnum"] = merged["norm_sbmnum_metric"].fillna(merged.get("norm_sbmnum_base"))
        elif "norm_sbmnum_base" in merged.columns:
            merged["norm_sbmnum"] = merged["norm_sbmnum_base"]
        else:
            merged["norm_sbmnum"] = 0.0

        merged = merged.drop(
            columns=[
                col
                for col in [
                    "avg_score_rate_metric",
                    "avg_score_rate_base",
                    "norm_sbmnum_metric",
                    "norm_sbmnum_base",
                ]
                if col in merged.columns
            ]
        )

        merged["submit_count"] = merged["submit_count"].astype(int)
        merged["avg_score"] = merged["avg_score"].fillna(0).round(2)
        merged["avg_score_rate"] = merged["avg_score_rate"].fillna(0).round(4)
        merged["norm_sbmnum"] = merged["norm_sbmnum"].fillna(0).round(4)
        merged = merged.sort_values("submit_count", ascending=False)
    else:
        merged = base_titles.copy()
        merged["submit_count"] = 0
        merged["avg_score"] = 0.0
        merged["avg_score_rate"] = merged["avg_score_rate"].fillna(0).round(4)
        merged["norm_sbmnum"] = merged["norm_sbmnum"].fillna(0).round(4)

    limited_titles = merged.head(limit).copy()
    knowledge_summary = _build_knowledge_summary(limited_titles)

    nodes = []
    links = []
    knowledge_set = set()

    for _, row in limited_titles.iterrows():
        knowledge_items = row.get("knowledge_list") or ["未知"]
        for knowledge in knowledge_items:
            if knowledge not in knowledge_set:
                nodes.append({"id": knowledge, "type": "knowledge"})
                knowledge_set.add(knowledge)
        nodes.append(
            {
                "id": row["title_id"],
                "type": "title",
                "knowledge": knowledge_items,
                "submit_count": int(row.get("submit_count", 0)),
                "avg_score": float(row.get("avg_score", 0)),
            }
        )
        for knowledge in knowledge_items:
            links.append(
                {
                    "source": knowledge,
                    "target": row["title_id"],
                    "value": float(row.get("avg_score_rate", 0)),
                }
            )

    payload_titles = limited_titles.drop(columns=["knowledge_list"], errors="ignore").to_dict(orient="records")
    return jsonify(
        {
            "titles": payload_titles,
            "knowledge_summary": knowledge_summary,
            "knowledge_graph": {"nodes": nodes, "links": links},
        }
    )


@title_bp.route("/<title_id>", methods=["GET"])
def title_detail(title_id: str):
    title_id = str(title_id)
    titles = load_csv("题目数据特征/title_view_data.csv").rename(
        columns={
            "title_ID": "title_id",
            "t_mean_scorerate": "avg_score_rate",
            "difficulty_index": "difficulty",
            "difficulty_level": "difficulty_level",
        }
    )

    detail = titles[titles["title_id"] == title_id]
    if detail.empty:
        return jsonify({"error": "题目不存在"}), 404

    submissions = load_csv("学生数据/stu_title_stats_df.csv")
    submissions = (
        submissions[submissions["title_ID"] == title_id]
        .rename(columns={"student_ID": "student_id"})
        .sort_values("submit_num", ascending=False)
        .head(50)
    )

    return jsonify(
        {
            "title": detail.to_dict(orient="records")[0],
            "top_students": submissions.to_dict(orient="records"),
        }
    )

