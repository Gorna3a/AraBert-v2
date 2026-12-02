import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import StatusBadge from "../components/StatusBadge";
import { getBackendUrl, resetRuntimeBackendUrl } from "../utils/backendConfig";
import Dashboard from "./Dashboard";
import Models from "./Models";
import Playground from "./Playground";

const mockTasks = {
  total: 3,
  available_count: 3,
  tasks: [
    {
      id: "fill-mask",
      name: "Masked Language Modeling",
      description: "Predict missing [MASK] tokens.",
      available: true,
      requires_question: false,
      requires_mask: true,
      compatible_models: ["aubmindlab/bert-base-arabertv2", "aubmindlab/bert-base-arabertv02"],
      example_text: "عاصم +ة لبنان هي [MASK] .",
    },
    {
      id: "sentiment-analysis",
      name: "Sentiment Analysis",
      description: "Classify Arabic text sentiment.",
      available: true,
      requires_question: false,
      requires_mask: false,
      compatible_models: ["PRAli22/AraBert-Arabic-Sentiment-Analysis"],
      example_text: "هذا التطبيق رائع وسهل الاستخدام.",
    },
    {
      id: "question-answering",
      name: "Question Answering",
      description: "Extract answer from Arabic context.",
      available: true,
      requires_question: true,
      requires_mask: false,
      compatible_models: ["Khaaaleed5/arabert-qa"],
      example_text: "تقع مدينة القاهرة على ضفاف نهر النيل.",
      example_question: "أين تقع مدينة القاهرة؟",
    },
  ],
};

const mockModels = {
  total: 3,
  available_count: 3,
  provider: "transformers",
  device: "cpu",
  models: [
    {
      id: "aubmindlab/bert-base-arabertv2",
      name: "AraBERT v2 (Base)",
      description: "Primary Arabic BERT-Base encoder.",
      language: "Arabic (MSA)",
      architecture: "BERT-Base",
      tasks: ["fill-mask"],
      primary_task: "fill-mask",
      source_url: "https://huggingface.co/aubmindlab/bert-base-arabertv2",
      license: "Unspecified on HF card",
      provider: "transformers",
      available: true,
      featured: true,
    },
    {
      id: "PRAli22/AraBert-Arabic-Sentiment-Analysis",
      name: "AraBERT Arabic Sentiment",
      description: "Fine-tuned AraBERT Arabic sentiment classifier.",
      language: "Arabic",
      architecture: "AraBERT",
      tasks: ["sentiment-analysis"],
      primary_task: "sentiment-analysis",
      source_url: "https://huggingface.co/PRAli22/AraBert-Arabic-Sentiment-Analysis",
      license: "apache-2.0",
      provider: "transformers",
      available: true,
      featured: true,
    },
    {
      id: "Khaaaleed5/arabert-qa",
      name: "AraBERT Question Answering",
      description: "Extractive AraBERT QA model.",
      language: "Arabic",
      architecture: "AraBERT",
      tasks: ["question-answering"],
      primary_task: "question-answering",
      source_url: "https://huggingface.co/Khaaaleed5/arabert-qa",
      license: "mit",
      provider: "transformers",
      available: true,
      featured: false,
    },
  ],
};

function mockCatalogFetch(extraHandler?: (url: string) => Promise<Response> | Response) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith("/api/tasks")) {
      return new Response(JSON.stringify(mockTasks), { status: 200 });
    }
    if (url.includes("/api/models")) {
      return new Response(JSON.stringify(mockModels), { status: 200 });
    }
    if (url.endsWith("/api/health")) {
      return new Response(
        JSON.stringify({
          status: "healthy",
          project: "AraBERT Playground",
          version: "0.3.0",
          provider: "transformers",
          device: "cpu",
          loaded_models: [],
          timestamp: "2026-12-02T00:00:00Z",
        }),
        { status: 200 }
      );
    }
    if (extraHandler) {
      return extraHandler(url);
    }
    return new Response(JSON.stringify({ detail: "Not found" }), { status: 404 });
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (typeof window.localStorage?.clear === "function") {
    window.localStorage.clear();
  }
});

describe("Dashboard page", () => {
  it("renders overview stats, featured models, and tasks from backend", async () => {
    mockCatalogFetch();
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    );

    expect(screen.getByText("Explore Arabic NLP.")).toBeInTheDocument();
    expect(await screen.findByText("AraBERT v2 (Base)")).toBeInTheDocument();
    expect(screen.getByText("AraBERT Arabic Sentiment")).toBeInTheDocument();
    expect(screen.getByText("Transformers")).toBeInTheDocument();
    expect(screen.getByText(/No inference runs recorded/i)).toBeInTheDocument();
  });
});

describe("Models page", () => {
  it("renders model catalogue and supports search and task filtering", async () => {
    const user = userEvent.setup();
    mockCatalogFetch();

    render(
      <MemoryRouter>
        <Models />
      </MemoryRouter>
    );

    expect(await screen.findByText("AraBERT v2 (Base)")).toBeInTheDocument();
    expect(screen.getByText("AraBERT Arabic Sentiment")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sentiment Analysis" }));
    expect(screen.queryByText("AraBERT v2 (Base)")).not.toBeInTheDocument();
    expect(screen.getByText("AraBERT Arabic Sentiment")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All tasks" }));
    await user.type(screen.getByLabelText("Search models"), "arabertv2");
    expect(screen.getByText("AraBERT v2 (Base)")).toBeInTheDocument();
    expect(screen.queryByText("AraBERT Arabic Sentiment")).not.toBeInTheDocument();
  });
});

describe("Playground page", () => {
  it("updates compatible models on task change, validates input, shows loading, and renders inference", async () => {
    const user = userEvent.setup();
    let resolveRun: (res: Response) => void;
    const runPromise = new Promise<Response>((resolve) => {
      resolveRun = resolve;
    });

    mockCatalogFetch((url) => {
      if (url.endsWith("/api/playground/run")) {
        return runPromise;
      }
      return new Response("{}", { status: 404 });
    });

    render(
      <MemoryRouter>
        <Playground />
      </MemoryRouter>
    );

    const taskSelect = (await screen.findByLabelText("NLP TASK")) as HTMLSelectElement;
    await waitFor(() => expect(taskSelect.options.length).toBe(3));

    await user.selectOptions(taskSelect, "sentiment-analysis");
    const modelSelect = screen.getByLabelText("PRETRAINED MODEL") as HTMLSelectElement;
    expect(modelSelect.value).toBe("PRAli22/AraBert-Arabic-Sentiment-Analysis");

    await user.click(screen.getByRole("button", { name: /Clear/i }));
    await user.click(screen.getByRole("button", { name: /Run Sentiment Analysis/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please enter text before running inference.");

    await user.click(screen.getByRole("button", { name: /Load example/i }));
    await user.click(screen.getByRole("button", { name: /Run Sentiment Analysis/i }));

    expect(screen.getByRole("button", { name: /Running Inference.../i })).toBeDisabled();

    resolveRun!(
      new Response(
        JSON.stringify({
          task: "sentiment-analysis",
          model: "PRAli22/AraBert-Arabic-Sentiment-Analysis",
          provider: "transformers",
          result: {
            top_label: "Positive",
            top_score: 0.96,
            items: [
              { label: "Positive", score: 0.96 },
              { label: "Neutral", score: 0.03 },
              { label: "Negative", score: 0.01 },
            ],
          },
        }),
        { status: 200 }
      )
    );

    expect(await screen.findAllByText("96.0%")).toHaveLength(2);
    expect(screen.getByText("إيجابي")).toBeInTheDocument();
  });

  it("displays backend inference error cleanly", async () => {
    const user = userEvent.setup();
    mockCatalogFetch((url) => {
      if (url.endsWith("/api/playground/run")) {
        return new Response(
          JSON.stringify({ detail: "Failed to load model weights." }),
          { status: 503 }
        );
      }
      return new Response("{}", { status: 404 });
    });

    render(
      <MemoryRouter>
        <Playground />
      </MemoryRouter>
    );

    const runBtn = await screen.findByRole("button", { name: /Run Masked Language Modeling/i });
    await waitFor(() => expect(runBtn).not.toBeDisabled());
    await user.click(runBtn);

    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to load model weights.");
  });

  it("shows a friendly offline Colab message when the backend is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    render(
      <MemoryRouter>
        <Playground />
      </MemoryRouter>
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/Cannot reach the AraBERT backend/i);
    expect(alert).toHaveTextContent(/Google Colab/i);
  });
});

describe("Runtime backend URL configuration", () => {
  it("allows changing and resetting the backend URL at runtime without rebuilding", async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();

    render(<StatusBadge online={false} onRefresh={onRefresh} />);

    expect(screen.getByText("Backend offline")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Configure backend URL/i }));

    const urlInput = screen.getByLabelText("Backend API URL");
    await user.clear(urlInput);
    await user.type(urlInput, "https://demo-tunnel.trycloudflare.com/");
    await user.click(screen.getByRole("button", { name: "Connect" }));

    expect(getBackendUrl()).toBe("https://demo-tunnel.trycloudflare.com");
    expect(onRefresh).toHaveBeenCalled();

    resetRuntimeBackendUrl();
    expect(getBackendUrl()).toBe("http://127.0.0.1:8000");
  });
});
