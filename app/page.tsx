"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Clipboard,
  Download,
  FileJson,
  ImageIcon,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { composePrompts } from "@/lib/prompt-engine";
import {
  defaultPromptValues,
  promptSchema,
  type PromptFormValues,
} from "@/lib/schema";
import { cn } from "@/lib/utils";

const tabs = ["Master", "Compact", "Structured", "DNA", "JSON"] as const;
type Tab = (typeof tabs)[number];

const sectionMeta = {
  "Core Brief": "Define the subject and core idea.",
  Composition: "Framing, camera, and perspective.",
  "Style System": "Visual style, mood, and references.",
  "Technical Controls": "Technical knobs and constraints.",
  "Reference And Guardrails": "References, limits, and red flags.",
} as const;

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("Master");
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const form = useForm<PromptFormValues>({
    resolver: zodResolver(promptSchema),
    mode: "onChange",
    defaultValues: defaultPromptValues,
  });

  const values = form.watch();
  const outputs = useMemo(() => composePrompts(values), [values]);
  const activeOutput = outputForTab(outputs, activeTab);

  async function copyOutput() {
    await navigator.clipboard.writeText(activeOutput);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  function exportFile(kind: "txt" | "json") {
    const content = kind === "json" ? outputs.json : activeOutput;
    const blob = new Blob([content], {
      type: kind === "json" ? "application/json" : "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `prompt-atelier-${activeTab.toLowerCase()}.${kind}`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function analyzeReference(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      const max = 96;
      const ratio = image.width / image.height;
      canvas.width = ratio >= 1 ? max : Math.max(1, Math.round(max * ratio));
      canvas.height = ratio >= 1 ? Math.max(1, Math.round(max / ratio)) : max;
      const context = canvas.getContext("2d");
      context?.drawImage(image, 0, 0, canvas.width, canvas.height);
      const swatches = context ? extractSwatches(context, canvas.width, canvas.height) : [];
      const notes = [
        `${file.name} (${file.type || "unknown type"})`,
        `${image.width}x${image.height}px, aspect ${ratio.toFixed(2)}:1`,
        swatches.length ? `dominant browser-sampled colors ${swatches.join(", ")}` : "",
        "Use as visual reference only; do not copy private marks, identities, or exact proprietary layout.",
      ]
        .filter(Boolean)
        .join("; ");
      form.setValue("referenceNotes", notes, { shouldDirty: true, shouldValidate: true });
    };
    image.src = url;
  }

  return (
    <main className="atelier-shell min-h-screen px-3 py-0 sm:px-6">
      <div className="atelier-frame mx-auto min-h-screen max-w-5xl">
        <header className="grid grid-cols-[56px_1fr] border-b-2 border-[#2c2c2c] sm:grid-cols-[72px_1fr]">
          <div className="flex h-16 items-center justify-center border-r-2 border-[#2c2c2c] sm:h-20">
            <div className="flex h-8 w-8 items-center justify-center border-2 border-white bg-white text-sm font-black text-black">
              PA
            </div>
          </div>
          <div className="flex h-16 items-center justify-between px-4 sm:h-20 sm:px-7">
            <div className="atelier-caps text-white">Prompt Atelier</div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Reset form"
              onClick={() => form.reset(defaultPromptValues)}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
          <div className="atelier-caps mb-6 text-muted-foreground">01 / Workbench</div>
          <h1 className="atelier-title max-w-4xl text-[4.55rem] text-white sm:text-[7.3rem] lg:text-[9.4rem]">
            Prompt Atelier
          </h1>
          <p className="mt-6 max-w-xl font-mono text-sm uppercase leading-7 tracking-[0.24em] text-muted-foreground sm:text-base">
            A local workbench for stylistically deep, production-ready GPT Image 2 prompts.
          </p>
        </section>

        <section className="border-y-2 border-[#2c2c2c] px-5 py-8 sm:px-8 lg:px-10">
          <div className="atelier-caps text-muted-foreground">02 / Mode</div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="atelier-caps text-white">Prompt Composer</div>
            <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <Sparkles className="h-4 w-4" />
              No image generation
            </div>
          </div>
        </section>

        <form className="px-5 py-5 sm:px-8 lg:px-10" onSubmit={(event) => event.preventDefault()}>
          <div className="atelier-border">
            <PromptSection index="03" title="Core Brief" open>
                <Field label="Subject">
                  <Textarea {...form.register("subject")} className="min-h-20" />
                </Field>
              </PromptSection>

            <PromptSection index="04" title="Audience & Intent" open>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Intent">
                  <Input {...form.register("intent")} />
                </Field>
                <Field label="Audience">
                  <Input {...form.register("audience")} />
                </Field>
              </div>
            </PromptSection>

            <PromptSection index="05" title="Style System">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Style Domain">
                  <Input {...form.register("styleDomain")} />
                </Field>
                <Field label="Palette">
                  <Input {...form.register("palette")} />
                </Field>
              </div>
              <Field label="Style Modifiers">
                <Textarea {...form.register("styleModifiers")} />
              </Field>
            </PromptSection>

            <PromptSection index="06" title="Composition">
                <Field label="Composition">
                  <Textarea {...form.register("composition")} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Viewpoint">
                    <Input {...form.register("viewpoint")} />
                  </Field>
                  <Field label="Environment">
                    <Input {...form.register("environment")} />
                  </Field>
                </div>
              </PromptSection>

            <PromptSection index="07" title="Lighting & Color">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Lighting">
                    <Textarea {...form.register("lighting")} />
                  </Field>
                  <Field label="Materials">
                    <Textarea {...form.register("materials")} />
                  </Field>
                </div>
              </PromptSection>

            <PromptSection index="08" title="Technical Controls">
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Size">
                    <Select {...form.register("size")}>
                      <option value="1024x1024">1024x1024</option>
                      <option value="1024x1536">1024x1536</option>
                      <option value="1536x1024">1536x1024</option>
                      <option value="auto">auto</option>
                    </Select>
                  </Field>
                  <Field label="Quality">
                    <Select {...form.register("quality")}>
                      <option value="high">high</option>
                      <option value="medium">medium</option>
                      <option value="low">low</option>
                      <option value="auto">auto</option>
                    </Select>
                  </Field>
                  <Field label="Format">
                    <Select {...form.register("outputFormat")}>
                      <option value="png">png</option>
                      <option value="webp">webp</option>
                      <option value="jpeg">jpeg</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Fidelity Priorities">
                  <Textarea {...form.register("fidelity")} />
                </Field>
                <Field label="Typography">
                  <Textarea {...form.register("typography")} />
                </Field>
              </PromptSection>

            <PromptSection index="09" title="References & Guardrails">
                <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                  <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-input bg-black px-3 text-center font-mono text-sm uppercase tracking-[0.16em] text-muted-foreground hover:border-white hover:text-white">
                    <ImageIcon className="h-5 w-5" />
                    Reference upload for local analysis
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/*"
                      onChange={(event) => analyzeReference(event.target.files?.[0])}
                    />
                  </label>
                  <div className="flex min-h-32 items-center justify-center overflow-hidden border-2 border-input bg-muted">
                    {preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview} alt="Reference preview" className="h-full w-full object-cover" />
                    ) : (
                      <span className="px-3 text-center text-xs text-muted-foreground">
                        No image loaded
                      </span>
                    )}
                  </div>
                </div>
                <Field label="Reference Notes">
                  <Textarea {...form.register("referenceNotes")} />
                </Field>
                <Field label="Exclusions">
                  <Textarea {...form.register("exclusions")} />
                </Field>
              </PromptSection>
          </div>
        </form>

        <section className="atelier-rule px-5 py-7 sm:px-8 lg:px-10">
          <div className="mb-5 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <div className="atelier-caps text-muted-foreground">10 / Output</div>
              <h2 className="atelier-title mt-3 text-5xl text-white sm:text-7xl">Generated Prompt</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-[auto_auto] sm:items-end">
              <div>
                <p className="atelier-caps text-muted-foreground">
                  Prompt Quality
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="text-5xl font-black tabular-nums text-white">{outputs.score}</div>
                  <div className="flex gap-1">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <span
                        key={index}
                        className={cn(
                          "h-2 w-7 border border-white",
                          outputs.score >= (index + 1) * 16 ? "bg-white" : "bg-black"
                        )}
                      />
                    ))}
                  </div>
                  <span className="hidden font-mono text-xs uppercase tracking-[0.18em] text-white sm:inline">
                    Excellent
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                <Button variant="secondary" onClick={copyOutput}>
                  <Clipboard className="h-4 w-4" />
                  {copied ? "Copied" : "Copy"}
                </Button>
                <Button variant="secondary" onClick={() => exportFile("txt")}>
                  <Download className="h-4 w-4" />
                  TXT
                </Button>
                <Button variant="secondary" onClick={() => exportFile("json")}>
                  <FileJson className="h-4 w-4" />
                  JSON
                </Button>
              </div>
            </div>
          </div>

          <div className="atelier-border">
            <div className="overflow-x-auto border-b-2 border-[#2c2c2c]">
              <div className="grid min-w-[560px] grid-cols-5">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "h-14 border-r-2 border-[#2c2c2c] font-mono text-xs uppercase tracking-[0.24em] transition last:border-r-0",
                      activeTab === tab
                        ? "bg-white text-black"
                        : "bg-black text-muted-foreground hover:bg-white hover:text-black"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-0 lg:grid-cols-[1fr_280px]">
              <pre className="min-h-[360px] overflow-auto whitespace-pre-wrap border-b-2 border-[#2c2c2c] bg-black p-5 font-mono text-sm leading-6 text-white sm:p-7 lg:border-b-0 lg:border-r-2">
                {activeOutput}
              </pre>
              <aside className="grid content-start gap-0">
                <div className="border-b-2 border-[#2c2c2c] p-5">
                  <p className="atelier-caps text-white">Issue Hints</p>
                  {outputs.issues.length ? (
                    <ul className="mt-4 space-y-3 font-mono text-xs leading-5 text-muted-foreground">
                      {outputs.issues.map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 font-mono text-xs uppercase leading-5 tracking-[0.12em] text-muted-foreground">
                      The prompt has strong subject, style, technical, and guardrail coverage.
                    </p>
                  )}
                </div>
                <div className="p-5 font-mono text-xs uppercase leading-5 tracking-[0.12em] text-muted-foreground">
                  Output is composed locally in your browser. Reference uploads are not stored and no
                  image request is made.
                </div>
              </aside>
            </div>
          </div>
        </section>

        <footer className="atelier-rule px-5 py-8 text-center sm:px-8 lg:px-10">
          <span className="atelier-caps text-muted-foreground">Docs</span>
        </footer>
      </div>
    </main>
  );
}

function PromptSection({
  index,
  title,
  open,
  children,
}: {
  index: string;
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  const description = sectionMeta[title as keyof typeof sectionMeta] ?? "Production details and constraints.";

  return (
    <details open={open} className="group border-b-2 border-[#2c2c2c] last:border-b-0">
      <summary className="grid cursor-pointer list-none grid-cols-[44px_1fr_32px] items-center gap-4 px-4 py-5 sm:grid-cols-[64px_1fr_minmax(220px,0.8fr)_32px]">
        <span className="font-mono text-xs font-bold tracking-[0.24em] text-muted-foreground">
          {index}
        </span>
        <span className="atelier-caps text-base text-white sm:text-xl">{title}</span>
        <span className="hidden font-mono text-xs leading-5 text-muted-foreground sm:block">
          {description}
        </span>
        <span className="text-3xl font-light leading-none text-white transition group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="space-y-4 border-t-2 border-[#2c2c2c] p-4 sm:p-6">{children}</div>
    </details>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-2">
      <span className="atelier-caps text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function outputForTab(outputs: ReturnType<typeof composePrompts>, tab: Tab) {
  switch (tab) {
    case "Master":
      return outputs.master;
    case "Compact":
      return outputs.compact;
    case "Structured":
      return outputs.structured;
    case "DNA":
      return outputs.dna;
    case "JSON":
      return outputs.json;
  }
}

function extractSwatches(
  context: CanvasRenderingContext2D,
  width: number,
  height: number
) {
  const data = context.getImageData(0, 0, width, height).data;
  const buckets = new Map<string, number>();
  for (let index = 0; index < data.length; index += 16) {
    const alpha = data[index + 3];
    if (alpha < 128) continue;
    const r = Math.round(data[index] / 32) * 32;
    const g = Math.round(data[index + 1] / 32) * 32;
    const b = Math.round(data[index + 2] / 32) * 32;
    const key = rgbToHex(r, g, b);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([color]) => color);
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0"))
    .join("")}`;
}
