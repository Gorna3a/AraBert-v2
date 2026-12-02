"""FastAPI endpoint tests for health, model catalogue, tasks, and Transformers playground."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.services.transformers_service import TransformersService


def _make_client(monkeypatch=None, runner_map=None) -> TestClient:
    settings = Settings(device="cpu", max_cached_models=6)
    service = TransformersService(settings=settings)
    if monkeypatch is not None and runner_map is not None:
        monkeypatch.setattr(
            TransformersService,
            "_build_runner_sync",
            lambda self, task, model_id: runner_map[task],
        )
    app = create_app(settings=settings, transformers_service=service)
    return TestClient(app)


def test_health_and_root_without_paid_api() -> None:
    client = _make_client()
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["status"] == "running"
    assert root.json()["provider"] == "transformers"

    health = client.get("/api/health")
    assert health.status_code == 200
    data = health.json()
    assert data["status"] == "healthy"
    assert data["provider"] == "transformers"
    assert data["device"] == "cpu"
    assert "hf_configured" not in data


def test_vercel_cors_preflight_allowed() -> None:
    client = _make_client()
    preflight = client.options(
        "/api/playground/run",
        headers={
            "Origin": "https://arabert-playground-demo.vercel.app",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "https://arabert-playground-demo.vercel.app"


def test_models_and_tasks_catalogue_and_lookup() -> None:
    client = _make_client()

    models_res = client.get("/api/models")
    assert models_res.status_code == 200
    payload = models_res.json()
    assert payload["total"] >= 14
    assert payload["available_count"] == payload["total"]
    assert payload["provider"] == "transformers"

    arabert_res = client.get("/api/models/aubmindlab/bert-base-arabertv2")
    assert arabert_res.status_code == 200
    assert arabert_res.json()["name"] == "AraBERT v2 (Base)"
    assert arabert_res.json()["provider"] == "transformers"

    filtered = client.get("/api/models?task=ner&available_only=true")
    assert filtered.status_code == 200
    assert any(m["id"] == "MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp" for m in filtered.json()["models"])

    not_found = client.get("/api/models/unknown/missing-model")
    assert not_found.status_code == 404

    tasks_res = client.get("/api/tasks")
    assert tasks_res.status_code == 200
    task_ids = {t["id"] for t in tasks_res.json()["tasks"]}
    assert {"sentiment-analysis", "fill-mask", "ner", "question-answering", "text-classification", "translation"}.issubset(task_ids)


def test_playground_run_input_validation() -> None:
    client = _make_client()

    # Empty / whitespace text -> 422
    res_empty = client.post(
        "/api/playground/run",
        json={"task": "sentiment-analysis", "model": "PRAli22/AraBert-Arabic-Sentiment-Analysis", "text": "   "},
    )
    assert res_empty.status_code == 422

    # Long text (> 4000 chars) -> 422
    res_long = client.post(
        "/api/playground/run",
        json={"task": "sentiment-analysis", "model": "PRAli22/AraBert-Arabic-Sentiment-Analysis", "text": "أ" * 4001},
    )
    assert res_long.status_code == 422

    # Unknown task -> 400
    res_bad_task = client.post(
        "/api/playground/run",
        json={"task": "summarization", "model": "aubmindlab/bert-base-arabertv2", "text": "مرحبا"},
    )
    assert res_bad_task.status_code == 400

    # Unknown model -> 404
    res_bad_model = client.post(
        "/api/playground/run",
        json={"task": "sentiment-analysis", "model": "does/not-exist", "text": "مرحبا"},
    )
    assert res_bad_model.status_code == 404

    # Incompatible task/model -> 400
    res_mismatch = client.post(
        "/api/playground/run",
        json={"task": "sentiment-analysis", "model": "aubmindlab/bert-base-arabertv2", "text": "مرحبا"},
    )
    assert res_mismatch.status_code == 400

    # Fill-mask without [MASK] -> 422
    res_no_mask = client.post(
        "/api/playground/run",
        json={"task": "fill-mask", "model": "aubmindlab/bert-base-arabertv2", "text": "عاصمة لبنان هي بيروت"},
    )
    assert res_no_mask.status_code == 422

    # QA without question -> 422
    res_no_q = client.post(
        "/api/playground/run",
        json={"task": "question-answering", "model": "Khaaaleed5/arabert-qa", "text": "تقع القاهرة على النيل"},
    )
    assert res_no_q.status_code == 422


def test_playground_run_all_tasks_success(monkeypatch) -> None:
    runners = {
        "fill-mask": lambda _txt: [{"token_str": "بيروت", "score": 0.91, "sequence": "عاصمة لبنان هي بيروت ."}],
        "sentiment-analysis": lambda _txt: [[{"label": "Positive", "score": 0.95}, {"label": "Negative", "score": 0.05}]],
        "ner": lambda _txt: [{"entity_group": "LOC", "word": "القاهرة", "score": 0.98, "start": 10, "end": 17}],
        "question-answering": lambda question, context: {"answer": "نهر النيل", "score": 0.87, "start": 20, "end": 29},
        "text-classification": lambda _txt: [[{"label": "Gulf", "score": 0.82}]],
    }
    client = _make_client(monkeypatch=monkeypatch, runner_map=runners)

    res_fm = client.post(
        "/api/playground/run",
        json={"task": "fill-mask", "model": "aubmindlab/bert-base-arabertv2", "text": "عاصم +ة لبنان هي [MASK] ."},
    )
    assert res_fm.status_code == 200
    assert res_fm.json()["provider"] == "transformers"
    assert res_fm.json()["result"]["predictions"][0]["token_str"] == "بيروت"

    res_sa = client.post(
        "/api/playground/run",
        json={"task": "sentiment-analysis", "model": "PRAli22/AraBert-Arabic-Sentiment-Analysis", "text": "تطبيق ممتاز"},
    )
    assert res_sa.status_code == 200
    assert res_sa.json()["result"]["top_label"] == "Positive"

    res_ner = client.post(
        "/api/playground/run",
        json={"task": "ner", "model": "MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp", "text": "زرت مدينة القاهرة"},
    )
    assert res_ner.status_code == 200
    assert res_ner.json()["result"]["entities"][0]["word"] == "القاهرة"

    res_qa = client.post(
        "/api/playground/run",
        json={
            "task": "question-answering",
            "model": "Khaaaleed5/arabert-qa",
            "text": "تقع مدينة القاهرة على ضفاف نهر النيل.",
            "question": "أين تقع القاهرة؟",
        },
    )
    assert res_qa.status_code == 200
    assert res_qa.json()["result"]["answer"] == "نهر النيل"
