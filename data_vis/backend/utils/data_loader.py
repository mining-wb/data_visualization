from functools import lru_cache
import json
from pathlib import Path
from typing import Any, Dict, Optional

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data"

#解析文件路径
def _resolve_path(filename: str) -> Path:
    path = Path(filename)
    if path.is_absolute():
        return path

    if filename.startswith("data/"):
        return PROJECT_ROOT / filename

    candidate = DATA_DIR / filename
    if candidate.exists():
        return candidate

    return DATA_DIR / filename


#读取csv文件
@lru_cache(maxsize=32)
def load_csv(filename: str, *, dtype: Optional[Dict[str, Any]] = None) -> pd.DataFrame:
    csv_path = _resolve_path(filename)
    return pd.read_csv(csv_path, dtype=dtype)

#读取json文件
@lru_cache(maxsize=32)
def load_json(filename: str) -> Any:
    json_path = _resolve_path(filename)
    with json_path.open("r", encoding="utf-8") as f:
        return json.load(f)

