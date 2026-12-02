"""Verified Hugging Face Transformers model and NLP task catalogue for AraBERT Playground."""

from __future__ import annotations

from typing import List, Optional

from app.schemas.inference import ModelInfo, TaskInfo

TASKS_CATALOG: List[TaskInfo] = [
    TaskInfo(
        id="fill-mask",
        name="Masked Language Modeling",
        description="Predict missing [MASK] tokens in Arabic sentences using AraBERT.",
        available=True,
        requires_mask=True,
        compatible_models=[
            "aubmindlab/bert-base-arabertv2",
            "aubmindlab/bert-base-arabertv02",
            "aubmindlab/bert-base-arabertv02-twitter",
        ],
        example_text="عاصم +ة لبنان هي [MASK] .",
    ),
    TaskInfo(
        id="sentiment-analysis",
        name="Sentiment Analysis",
        description="Classify Arabic text into positive, negative, neutral, or mixed sentiment.",
        available=True,
        compatible_models=[
            "PRAli22/AraBert-Arabic-Sentiment-Analysis",
            "CAMeL-Lab/bert-base-arabic-camelbert-mix-sentiment",
            "CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment",
        ],
        example_text="هذا التطبيق رائع وسهل الاستخدام، أنصح الجميع بتجربته.",
    ),
    TaskInfo(
        id="ner",
        name="Named Entity Recognition",
        description="Extract people, locations, organizations, and miscellaneous entities from Arabic text.",
        available=True,
        compatible_models=[
            "MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp",
            "CAMeL-Lab/bert-base-arabic-camelbert-mix-ner",
            "CAMeL-Lab/bert-base-arabic-camelbert-msa-ner",
        ],
        example_text="التقى الدكتور أحمد في مدينة القاهرة بممثلي منظمة اليونسكو.",
    ),
    TaskInfo(
        id="question-answering",
        name="Question Answering",
        description="Extract an answer span from an Arabic context paragraph given a question.",
        available=True,
        requires_question=True,
        compatible_models=[
            "Khaaaleed5/arabert-qa",
            "timpal0l/mdeberta-v3-base-squad2",
            "deepset/xlm-roberta-large-squad2",
        ],
        example_text="تقع مدينة القاهرة على ضفاف نهر النيل وهي عاصمة جمهورية مصر العربية وأكبر مدنها من حيث عدد السكان.",
        example_question="أين تقع مدينة القاهرة؟",
    ),
    TaskInfo(
        id="text-classification",
        name="Text Classification",
        description="Classify Arabic dialect or detect the language of a given text.",
        available=True,
        compatible_models=[
            "CAMeL-Lab/bert-base-arabic-camelbert-mix-did-madar-corpus26",
            "papluca/xlm-roberta-base-language-detection",
        ],
        example_text="شلونك اليوم؟ إن شاء الله أمورك كلها طيبة.",
    ),
    TaskInfo(
        id="translation",
        name="Translation",
        description="Translate between Arabic and English using pretrained MarianMT models.",
        available=True,
        compatible_models=[
            "Helsinki-NLP/opus-mt-ar-en",
            "Helsinki-NLP/opus-mt-en-ar",
        ],
        example_text="يساعد الذكاء الاصطناعي في تطوير أدوات متقدمة لمعالجة اللغة العربية.",
    ),
]

MODELS_CATALOG: List[ModelInfo] = [
    ModelInfo(
        id="aubmindlab/bert-base-arabertv2",
        name="AraBERT v2 (Base)",
        description="Primary featured Arabic BERT-Base encoder pretrained by AUB Mind Lab on 77GB of Arabic text.",
        language="Arabic (MSA)",
        architecture="BERT-Base (136M params, Farasa pre-segmented)",
        tasks=["fill-mask"],
        primary_task="fill-mask",
        source_url="https://huggingface.co/aubmindlab/bert-base-arabertv2",
        license="Unspecified on HF card (research / AUB Mind Lab)",
        provider="transformers",
        available=True,
        featured=True,
        usage_note="Expects Farasa pre-segmented Arabic text for best Fill-Mask results (e.g. 'عاصم +ة لبنان هي [MASK] .').",
    ),
    ModelInfo(
        id="aubmindlab/bert-base-arabertv02",
        name="AraBERT v0.2 (Base)",
        description="Arabic BERT-Base encoder trained without Farasa pre-segmentation for direct unsegmented Arabic text.",
        language="Arabic (MSA)",
        architecture="BERT-Base (136M params)",
        tasks=["fill-mask"],
        primary_task="fill-mask",
        source_url="https://huggingface.co/aubmindlab/bert-base-arabertv02",
        license="Unspecified on HF card (research / AUB Mind Lab)",
        provider="transformers",
        available=True,
        featured=True,
        usage_note="Works directly on standard Arabic text containing [MASK], such as 'عاصمة لبنان هي [MASK] .'.",
    ),
    ModelInfo(
        id="aubmindlab/bert-base-arabertv02-twitter",
        name="AraBERT v0.2 Twitter (Base)",
        description="AraBERT v0.2 further pretrained on Arabic tweets for social media and dialectal Masked LM.",
        language="Arabic (MSA & Dialects)",
        architecture="BERT-Base",
        tasks=["fill-mask"],
        primary_task="fill-mask",
        source_url="https://huggingface.co/aubmindlab/bert-base-arabertv02-twitter",
        license="Unspecified on HF card",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="PRAli22/AraBert-Arabic-Sentiment-Analysis",
        name="AraBERT Arabic Sentiment",
        description="Fine-tuned AraBERT sequence classification checkpoint for Arabic sentiment analysis.",
        language="Arabic",
        architecture="AraBERT (BertForSequenceClassification)",
        tasks=["sentiment-analysis"],
        primary_task="sentiment-analysis",
        source_url="https://huggingface.co/PRAli22/AraBert-Arabic-Sentiment-Analysis",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=True,
    ),
    ModelInfo(
        id="CAMeL-Lab/bert-base-arabic-camelbert-mix-sentiment",
        name="CAMeLBERT-Mix Sentiment",
        description="Arabic sentiment classifier fine-tuned on Modern Standard, Dialectal, and Classical Arabic.",
        language="Arabic (Mix: MSA, DA, CA)",
        architecture="BERT-Base (Sequence Classification)",
        tasks=["sentiment-analysis"],
        primary_task="sentiment-analysis",
        source_url="https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-mix-sentiment",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment",
        name="CAMeLBERT-DA Sentiment",
        description="Arabic sentiment analysis model specialized for dialectal Arabic social text.",
        language="Arabic (Dialectal)",
        architecture="BERT-Base (Sequence Classification)",
        tasks=["sentiment-analysis"],
        primary_task="sentiment-analysis",
        source_url="https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-da-sentiment",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp",
        name="AraBERT Arabic NER",
        description="Fine-tuned AraBERT token classification model for Arabic person, organization, and location entities.",
        language="Arabic",
        architecture="AraBERT (BertForTokenClassification)",
        tasks=["ner"],
        primary_task="ner",
        source_url="https://huggingface.co/MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp",
        license="mit",
        provider="transformers",
        available=True,
        featured=True,
    ),
    ModelInfo(
        id="CAMeL-Lab/bert-base-arabic-camelbert-mix-ner",
        name="CAMeLBERT-Mix NER",
        description="Arabic Named Entity Recognition model detecting persons, locations, organizations, and miscellaneous entities.",
        language="Arabic (Mix: MSA, DA, CA)",
        architecture="BERT-Base (Token Classification)",
        tasks=["ner"],
        primary_task="ner",
        source_url="https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-mix-ner",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="CAMeL-Lab/bert-base-arabic-camelbert-msa-ner",
        name="CAMeLBERT-MSA NER",
        description="Named Entity Recognition model trained on Modern Standard Arabic corpora.",
        language="Arabic (MSA)",
        architecture="BERT-Base (Token Classification)",
        tasks=["ner"],
        primary_task="ner",
        source_url="https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-msa-ner",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="Khaaaleed5/arabert-qa",
        name="AraBERT Question Answering",
        description="Extractive Arabic Question Answering checkpoint fine-tuned on AraBERT.",
        language="Arabic",
        architecture="AraBERT (BertForQuestionAnswering)",
        tasks=["question-answering"],
        primary_task="question-answering",
        source_url="https://huggingface.co/Khaaaleed5/arabert-qa",
        license="mit",
        provider="transformers",
        available=True,
        featured=True,
    ),
    ModelInfo(
        id="timpal0l/mdeberta-v3-base-squad2",
        name="mDeBERTa-v3 Multilingual QA",
        description="Multilingual extractive Question Answering model fine-tuned on SQuAD 2.0, supporting Arabic passages.",
        language="Multilingual (incl. Arabic)",
        architecture="DeBERTa-v3 Base (QA)",
        tasks=["question-answering"],
        primary_task="question-answering",
        source_url="https://huggingface.co/timpal0l/mdeberta-v3-base-squad2",
        license="mit",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="deepset/xlm-roberta-large-squad2",
        name="XLM-RoBERTa Large SQuAD2",
        description="Multilingual extractive Question Answering model based on XLM-RoBERTa Large supporting Arabic.",
        language="Multilingual (incl. Arabic)",
        architecture="XLM-RoBERTa Large (QA)",
        tasks=["question-answering"],
        primary_task="question-answering",
        source_url="https://huggingface.co/deepset/xlm-roberta-large-squad2",
        license="cc-by-4.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="CAMeL-Lab/bert-base-arabic-camelbert-mix-did-madar-corpus26",
        name="CAMeLBERT-Mix Arabic Dialect ID",
        description="Identifies 26 Arabic dialect varieties (city dialects and MSA) using MADAR Corpus 26.",
        language="Arabic (26 Dialects & MSA)",
        architecture="BERT-Base (26-Class Classification)",
        tasks=["text-classification"],
        primary_task="text-classification",
        source_url="https://huggingface.co/CAMeL-Lab/bert-base-arabic-camelbert-mix-did-madar-corpus26",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="papluca/xlm-roberta-base-language-detection",
        name="XLM-RoBERTa Language Detection",
        description="Detects 20 languages including Arabic from short text snippets.",
        language="Multilingual (incl. Arabic)",
        architecture="XLM-RoBERTa Base (Classification)",
        tasks=["text-classification"],
        primary_task="text-classification",
        source_url="https://huggingface.co/papluca/xlm-roberta-base-language-detection",
        license="mit",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="Helsinki-NLP/opus-mt-ar-en",
        name="OPUS-MT Arabic → English",
        description="Neural machine translation model translating Arabic text into English.",
        language="Arabic → English",
        architecture="MarianMT",
        tasks=["translation"],
        primary_task="translation",
        source_url="https://huggingface.co/Helsinki-NLP/opus-mt-ar-en",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
    ),
    ModelInfo(
        id="Helsinki-NLP/opus-mt-en-ar",
        name="OPUS-MT English → Arabic",
        description="Neural machine translation model translating English text into Arabic.",
        language="English → Arabic",
        architecture="MarianMT",
        tasks=["translation"],
        primary_task="translation",
        source_url="https://huggingface.co/Helsinki-NLP/opus-mt-en-ar",
        license="apache-2.0",
        provider="transformers",
        available=True,
        featured=False,
        usage_note="Expects English source text and translates it to Arabic.",
    ),
]


def get_all_models(
    task: Optional[str] = None,
    search: Optional[str] = None,
    available_only: bool = False,
) -> List[ModelInfo]:
    """Filter registered models by task, search text, or availability."""
    results = list(MODELS_CATALOG)
    if task:
        task_norm = task.strip().lower()
        results = [m for m in results if task_norm in m.tasks]
    if available_only:
        results = [m for m in results if m.available]
    if search:
        q = search.strip().lower()
        results = [
            m
            for m in results
            if q in m.id.lower()
            or q in m.name.lower()
            or q in m.description.lower()
            or q in m.language.lower()
            or any(q in t.lower() for t in m.tasks)
        ]
    return results


def get_model_by_id(model_id: str) -> Optional[ModelInfo]:
    """Lookup a single model by its Hugging Face model ID."""
    target = model_id.strip()
    for model in MODELS_CATALOG:
        if model.id == target:
            return model
    return None


def get_all_tasks() -> List[TaskInfo]:
    """Return all supported NLP tasks."""
    return list(TASKS_CATALOG)


def get_task_by_id(task_id: str) -> Optional[TaskInfo]:
    """Lookup a task by its identifier."""
    target = task_id.strip().lower()
    for task in TASKS_CATALOG:
        if task.id == target:
            return task
    return None
