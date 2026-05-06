export type MarketingStoryboard = {
  source: {
    url: string;
    platform_guess: "douyin" | "xiaohongshu" | "shipinhao" | "unknown" | string;
    duration_sec: number;
    aspect_ratio: "9:16" | "16:9" | "1:1" | string;
    fps_estimate: number;
  };
  shots: Array<{
    shot_index: number;
    timestamp_sec: number;
    duration_sec: number;
    scene_description: string;
    product_shot: null | {
      in_frame: boolean;
      product_visible_pct: number;
      product_held_or_used: "held" | "used" | "standalone" | "background" | string;
      shot_language: string;
      lighting_treatment: string;
    };
    on_screen_text: string;
    audio_narration: string;
    narrative_role:
      | "hook"
      | "pain_point"
      | "product_intro"
      | "selling_point"
      | "data_proof"
      | "usage_demo"
      | "testimonial"
      | "cta"
      | "closing"
      | string;
    why_viral_reason: string;
  }>;
  overall_pattern: {
    hook_strategy: string;
    hero_moment_sec: number;
    narrative_arc: string;
    viral_drivers_top3: string[];
    replicable_template: string;
  };
  extractor_meta: {
    model: string;
    extraction_time_iso: string;
    schema_version: string;
  };
};

function stripMarkdownFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function assertObject(value: unknown, label: string): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`marketing-storyboard-extract 输出缺少对象字段: ${label}`);
  }
}

export function parseMarketingStoryboardText(text: string): MarketingStoryboard {
  const parsed = JSON.parse(stripMarkdownFence(text)) as unknown;
  assertObject(parsed, "root");
  assertObject(parsed.source, "source");
  if (!Array.isArray(parsed.shots)) throw new Error("marketing-storyboard-extract 输出缺少数组字段: shots");
  assertObject(parsed.overall_pattern, "overall_pattern");
  assertObject(parsed.extractor_meta, "extractor_meta");
  return parsed as MarketingStoryboard;
}

function markdownCell(value: unknown): string {
  return String(value ?? "")
    .replace(/\r?\n/g, "<br>")
    .replace(/\|/g, "\\|");
}

export function renderMarketingStoryboardMarkdown(storyboard: MarketingStoryboard): string {
  const rows = storyboard.shots.map((shot) =>
    [
      shot.shot_index,
      `${shot.timestamp_sec}s`,
      `${shot.duration_sec}s`,
      shot.narrative_role,
      shot.scene_description,
      shot.on_screen_text || shot.audio_narration,
      shot.why_viral_reason,
    ]
      .map(markdownCell)
      .join(" | ")
  );
  const drivers = storyboard.overall_pattern.viral_drivers_top3
    .map((driver, index) => `${index + 1}. ${driver}`)
    .join("\n");

  return [
    "# Marketing Storyboard Extract",
    "",
    "## Shots",
    "",
    "| # | Start | Duration | Role | Scene | Text | Viral Reason |",
    "|---|---:|---:|---|---|---|---|",
    ...rows.map((row) => `| ${row} |`),
    "",
    "## Overall Pattern",
    "",
    `- hook_strategy: ${storyboard.overall_pattern.hook_strategy}`,
    `- hero_moment_sec: ${storyboard.overall_pattern.hero_moment_sec}`,
    `- narrative_arc: ${storyboard.overall_pattern.narrative_arc}`,
    `- viral_drivers_top3:\n${drivers}`,
    `- replicable_template: ${storyboard.overall_pattern.replicable_template}`,
  ].join("\n");
}
