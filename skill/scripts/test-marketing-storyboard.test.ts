import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { parseMarketingStoryboardText, renderMarketingStoryboardMarkdown } from "./lib/marketing-storyboard";
import { TASK_TEMPLATES, listTaskKeys } from "./lib/prompts";

const TASK = "marketing-storyboard-extract";

describe("marketing storyboard extraction task", () => {
  const mockStoryboardText = `{
    "source": {
      "url": "https://example.com/ad.mp4",
      "platform_guess": "douyin",
      "duration_sec": 42.6,
      "aspect_ratio": "9:16",
      "fps_estimate": 30
    },
    "shots": [{
      "shot_index": 0,
      "timestamp_sec": 0.0,
      "duration_sec": 1.8,
      "scene_description": "近景, 女主手持产品对镜, 柔光暖调, 镜头缓慢推近至产品 logo, 背景虚化。",
      "product_shot": {
        "in_frame": true,
        "product_visible_pct": 0.6,
        "product_held_or_used": "held",
        "shot_language": "推近 logo",
        "lighting_treatment": "顶光打瓶身高光"
      },
      "on_screen_text": "用了 5 年精华都没这个见效快",
      "audio_narration": "诶这个真的三天就能看见变化",
      "narrative_role": "hook",
      "why_viral_reason": "0-1.8s 用反常识字幕制造认知差, 同时产品上脸特写把卖点视觉化, 钩子层和可复制层同时成立。"
    }],
    "overall_pattern": {
      "hook_strategy": "反常识陈述 + 产品慢镜上脸特写, 双重冲突制造好奇",
      "hero_moment_sec": 14.3,
      "narrative_arc": "钩子 → 痛点共情 → 数据砸脸 → CTA",
      "viral_drivers_top3": ["前 3 秒反常识强钩子", "产品特写降低理解成本", "CTA 与数据承诺连贯"],
      "replicable_template": "GPT Image 2 生成产品上脸特写、成分数据卡、CTA 定格三类关键帧, Seedance 2.0 做慢推近和字幕卡点。"
    },
    "extractor_meta": {
      "model": "doubao-seed-2-0-lite-260428",
      "extraction_time_iso": "2026-05-08T10:00:00Z",
      "schema_version": "1.0"
    }
  }`;

  test("registers as a video-only task with the marketing prompt", () => {
    expect(listTaskKeys()).toContain(TASK);

    const template = (TASK_TEMPLATES as Record<string, (typeof TASK_TEMPLATES)[keyof typeof TASK_TEMPLATES]>)[TASK];
    expect(template).toMatchObject({
      key: TASK,
      label: "营销爆款 storyboard JSON 提取",
      appliesTo: ["video"],
      audioOnly: false,
    });
    expect(template.systemPrompt).toContain("中文短视频爆款分析师");
    expect(template.userPrompt({})).toContain("storyboard 拆解");
    expect(template.userPrompt({})).toContain("why_viral_reason");
  });

  test("reference file carries the required schema and no placeholder", async () => {
    const promptPath = join(import.meta.dir, "..", "references", `${TASK}.md`);
    const reference = await Bun.file(promptPath).text();

    for (const marker of [
      "shot_index",
      "timestamp_sec",
      "duration_sec",
      "scene_description",
      "product_shot",
      "on_screen_text",
      "audio_narration",
      "narrative_role",
      "why_viral_reason",
      "overall_pattern",
      "replicable_template",
    ]) {
      expect(reference).toContain(marker);
    }
    expect(reference).not.toContain("{完整 schema 嵌入这里");
  });

  test("mock storyboard output parses with the downstream contract", () => {
    const parsed = JSON.parse(mockStoryboardText);

    expect(parsed.shots[0].narrative_role).toBe("hook");
    expect(parsed.overall_pattern.viral_drivers_top3).toHaveLength(3);
    expect(parsed.extractor_meta.schema_version).toBe("1.0");
  });

  test("renders parseable storyboard JSON into the human-readable markdown handoff", () => {
    const parsed = parseMarketingStoryboardText(`\n\`\`\`json\n${mockStoryboardText}\n\`\`\`\n`);
    const markdown = renderMarketingStoryboardMarkdown(parsed);

    expect(markdown).toContain("| # | Start | Duration | Role | Scene | Text | Viral Reason |");
    expect(markdown).toContain("反常识陈述 + 产品慢镜上脸特写");
    expect(markdown).toContain("replicable_template");
  });
});
