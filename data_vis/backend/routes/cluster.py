from dataclasses import dataclass
from typing import Dict, List, Optional

import numpy as np
import pandas as pd
from flask import Blueprint, jsonify, request
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

from utils.data_loader import load_csv

cluster_bp = Blueprint("cluster", __name__)

FEATURE_COLUMNS = [
    "score_bonus",
    "rank_bonus",
    "enthusiasm_bonus",
    "explore_bonus",
    "tc_bonus",
    "mem_bonus",
]


@dataclass
class ClusterConfig:
    n_clusters: int = 3
    class_id: Optional[str] = None
    major: Optional[str] = None


def _prepare_student_features(config: ClusterConfig) -> pd.DataFrame:
    df = load_csv("人题数据/stu_features.csv").rename(
        columns={
            "student_ID": "student_id",
            "class": "class_id",
            "major": "major_id",
            "_error_type_penalty": "error_penalty",
            "_test_num_penalty": "test_penalty",
        }
    )

    if config.class_id:
        df = df[df["class_id"].astype(str) == str(config.class_id)]
    if config.major:
        df = df[df["major_id"].astype(str) == str(config.major)]

    df = df.dropna(subset=FEATURE_COLUMNS)
    return df.reset_index(drop=True)


def _cluster_students(df: pd.DataFrame, config: ClusterConfig):
    features = df[FEATURE_COLUMNS].astype(float)
    scaler = StandardScaler()
    scaled = scaler.fit_transform(features)

    if config.n_clusters > len(df):
        config.n_clusters = max(1, len(df))

    if config.n_clusters <= 1 or len(df) <= 1:
        labels = np.zeros(len(df), dtype=int)
        model = None
    else:
        model = KMeans(n_clusters=config.n_clusters, random_state=42, n_init=10)
        labels = model.fit_predict(scaled)

    pca = PCA(n_components=2, random_state=42)
    coords = pca.fit_transform(scaled)

    df = df.copy()
    df["cluster"] = labels
    df["x"] = coords[:, 0]
    df["y"] = coords[:, 1]
    return df, model, scaler


def _cluster_summary(df: pd.DataFrame) -> List[Dict]:
    summaries = []
    for cluster_id, group in df.groupby("cluster"):
        summaries.append(
            {
                "cluster": int(cluster_id),
                "size": int(group.shape[0]),
                "features": {
                    feature.replace("_bonus", ""): round(float(group[feature].mean()), 4)
                    for feature in FEATURE_COLUMNS
                },
            }
        )
    return summaries


def _feature_distributions(df: pd.DataFrame) -> Dict[str, Dict]:
    distributions = {}
    for feature in FEATURE_COLUMNS:
        values = df[feature].astype(float).to_numpy()
        hist, bin_edges = np.histogram(values, bins=min(25, len(values) or 1))
        distributions[feature.replace("_bonus", "")] = {
            "min": float(np.min(values)),
            "max": float(np.max(values)),
            "mean": float(np.mean(values)),
            "hist": hist.tolist(),
            "bins": bin_edges.tolist(),
        }
    return distributions


def _student_scatter(df: pd.DataFrame) -> List[Dict]:
    scatter = df[
        [
            "student_id",
            "class_id",
            "major_id",
            "cluster",
            "x",
            "y",
            *FEATURE_COLUMNS,
        ]
    ].to_dict(orient="records")
    for item in scatter:
        item["cluster"] = int(item["cluster"])
        item["x"] = float(item["x"])
        item["y"] = float(item["y"])
    return scatter


def _apply_filters(query_args) -> ClusterConfig:
    try:
        n_clusters = int(query_args.get("n_clusters", 3))
    except ValueError:
        n_clusters = 3

    return ClusterConfig(
        n_clusters=max(1, min(n_clusters, 8)),
        class_id=query_args.get("class_id"),
        major=query_args.get("major"),
    )


@cluster_bp.route("/overview", methods=["GET"])
def cluster_overview():
    config = _apply_filters(request.args)
    df = _prepare_student_features(config)
    if df.empty:
        return jsonify({"scatter": [], "clusters": [], "distributions": {}})

    clustered_df, _, _ = _cluster_students(df, config)
    response = {
        "scatter": _student_scatter(clustered_df),
        "clusters": _cluster_summary(clustered_df),
        "distributions": _feature_distributions(clustered_df),
    }
    return jsonify(response)


def _filter_by_cluster(config: ClusterConfig, cluster_id: Optional[int]):
    df = _prepare_student_features(config)
    if df.empty:
        return df
    clustered_df, _, _ = _cluster_students(df, config)
    if cluster_id is not None:
        clustered_df = clustered_df[clustered_df["cluster"] == cluster_id]
    return clustered_df


@cluster_bp.route("/questions", methods=["GET"])
def cluster_question_view():
    config = _apply_filters(request.args)
    cluster_id = request.args.get("cluster")
    cluster_id = int(cluster_id) if cluster_id is not None else None

    clustered_df = _filter_by_cluster(config, cluster_id)
    if clustered_df.empty:
        return jsonify({"questions": []})

    student_ids = set(clustered_df["student_id"].astype(str).tolist())

    records = load_csv("Final_Merged_Data.csv").rename(
        columns={
            "student_ID": "student_id",
            "title_ID": "title_id",
            "knowledge": "knowledge_id",
        }
    )
    records = records[records["student_id"].astype(str).isin(student_ids)]
    if records.empty:
        return jsonify({"questions": []})

    records["datetime"] = pd.to_datetime(records["datetime"], errors="coerce")
    records = records.dropna(subset=["datetime"])

    summaries = []
    for title_id, group in records.groupby("title_id"):
        group = group.sort_values("datetime")
        timeline = (
            group.set_index("datetime")
            .resample("1W")
            .agg(
                submissions=("score", "count"),
                avg_score=("score", "mean"),
            )
            .reset_index()
        )
        summaries.append(
            {
                "title_id": title_id,
                "knowledge": group["knowledge_id"].mode().iloc[0] if not group["knowledge_id"].isna().all() else None,
                "difficulty": group["state"].mode().iloc[0],
                "avg_score": round(float(group["score"].mean()), 4),
                "submit_count": int(group.shape[0]),
                "timeline": [
                    {
                        "week": row["datetime"].strftime("%Y-%m-%d"),
                        "submissions": int(row["submissions"]),
                        "avg_score": round(float(row["avg_score"]), 4) if pd.notna(row["avg_score"]) else None,
                    }
                    for _, row in timeline.iterrows()
                ],
            }
        )

    summaries = sorted(summaries, key=lambda x: x["submit_count"], reverse=True)[:25]
    return jsonify({"questions": summaries})


@cluster_bp.route("/week", methods=["GET"])
def cluster_week_heatmap():
    config = _apply_filters(request.args)
    cluster_id = request.args.get("cluster")
    cluster_id = int(cluster_id) if cluster_id is not None else None

    clustered_df = _filter_by_cluster(config, cluster_id)
    if clustered_df.empty:
        return jsonify({"heatmap": []})

    student_ids = set(clustered_df["student_id"].astype(str).tolist())
    week_df = load_csv("周日志/data_submitRecords_with_week.csv").rename(
        columns={
            "student_ID": "student_id",
            "title_ID": "title_id",
        }
    )
    week_df = week_df[week_df["student_id"].astype(str).isin(student_ids)]
    if week_df.empty:
        return jsonify({"heatmap": []})

    week_df["week"] = week_df["week"].astype(int)
    heatmap = (
        week_df.groupby("week")
        .agg(
            avg_score=("score", "mean"),
            submissions=("title_id", "count"),
        )
        .reset_index()
        .rename(columns={"week": "week_index"})
    )
    heatmap["week"] = heatmap["week_index"].apply(lambda x: f"Week{x}")
    heatmap["avg_score"] = heatmap["avg_score"].round(4)
    heatmap["submissions"] = heatmap["submissions"].astype(int)

    records = heatmap.to_dict(orient="records")
    return jsonify({"heatmap": records})


@cluster_bp.route("/students", methods=["GET"])
def cluster_student_view():
    config = _apply_filters(request.args)
    cluster_id = request.args.get("cluster")
    cluster_id = int(cluster_id) if cluster_id is not None else None

    clustered_df = _filter_by_cluster(config, cluster_id)
    if clustered_df.empty:
        return jsonify({"students": []})

    students = clustered_df[
        [
            "student_id",
            "class_id",
            "major_id",
            "cluster",
            *FEATURE_COLUMNS,
        ]
    ].copy()
    students = students.sort_values("score_bonus", ascending=False)
    students["cluster"] = students["cluster"].astype(int)
    return jsonify({"students": students.to_dict(orient="records")})

