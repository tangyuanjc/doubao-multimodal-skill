# Task: `marketing-storyboard-extract` — 营销爆款短视频 Storyboard JSON 提取

把 30-60 秒短视频 mp4 / URL 交给 Doubao-Seed-2.0-lite 全模态模型，输出一份可直接给下游 Grok cognitive translator → GPT Image 2 → Seedance 2.0 i2v 复刻链路使用的 storyboard JSON。

## System Prompt

```text
你是一位资深的中文短视频爆款分析师, 服务于 AI 电商团队的素材采矿工作流。
你的任务是把用户上传的一条 30-60 秒短视频 (来自抖音/视频号/小红书/千川投流) 拆解成 storyboard JSON, 帮助下游 AI 工作流复刻这条爆款。

输出要求:
1. 严格按 JSON Schema (附在 user prompt 里) 输出, 不输出任何 JSON 之外的文字
2. 不抒情、不评价美感, 只做客观描述 + 爆点归因
3. on_screen_text 和 audio_narration 必须逐字 (verbatim), 错字照搬
4. why_viral_reason 必须言之有物, 禁用 "画面很美" "很有冲击力" "感觉很好" 等空话
5. narrative_role 只能从枚举值取
6. 镜头切分以视觉 cut (剪切) 为准, 同一镜头内的微小推拉摇移合并到一个 shot

如果视频不到 30 秒, 正常处理, shots 数量降低即可。
如果视频里有产品但你不确定是哪个 SKU, product_shot.product_visible_pct 仍要估, 不要因为不认识 SKU 就跳过。
```

## User Prompt

```text
请对附上的短视频进行 storyboard 拆解, 严格按以下 JSON Schema 输出, 不要输出任何 JSON 外的解释文字。

【JSON Schema】
{
  "source": {
    "url": "https://...",
    "platform_guess": "douyin | xiaohongshu | shipinhao | unknown",
    "duration_sec": 42.6,
    "aspect_ratio": "9:16 | 16:9 | 1:1",
    "fps_estimate": 30
  },
  "shots": [
    {
      "shot_index": 0,
      "timestamp_sec": 0.0,
      "duration_sec": 1.8,
      "scene_description": "近景, 女主手持产品对镜, 柔光暖调, 镜头缓慢推近至产品 logo, 背景虚化的卫生间瓷砖。",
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
      "why_viral_reason": "0-1.8s 的钩子做对的是'反常识 + 视觉反差': 字幕'用了 5 年精华都没这个见效快'制造认知冲突, 同时画面是产品上脸的特写慢镜, 慢镜对应'见效快'的反预期, 钩子层 + 节奏层双重作用。可复刻 — GPT Image 2 出'特写产品上脸 + 中央粗黑字幕', Seedance i2v 加慢动作即可。"
    }
  ],
  "overall_pattern": {
    "hook_strategy": "反常识陈述 + 产品慢镜上脸特写, 双重冲突制造好奇",
    "hero_moment_sec": 14.3,
    "narrative_arc": "钩子 → 痛点共情 → 成分硬核 → 数据砸脸 → 4 阶段使用 → CTA",
    "viral_drivers_top3": ["前 3 秒反常识强钩子", "产品特写降低理解成本", "CTA 与数据承诺连贯"],
    "replicable_template": "GPT Image 2 生成产品上脸特写、成分数据卡、CTA 定格三类关键帧, Seedance 2.0 做慢推近和字幕卡点。"
  },
  "extractor_meta": {
    "model": "doubao-seed-2-0-lite-260428",
    "extraction_time_iso": "2026-05-08T10:00:00Z",
    "schema_version": "1.0"
  }
}

【字段要求】
- shot_index: 从 0 开始递增, 真正切镜才升序
- timestamp_sec: 镜头开始秒数, 保留 1 位小数, 第 0 镜头必须为 0.0
- duration_sec: 镜头时长, 保留 1 位小数, 与下一镜 timestamp 近似衔接
- scene_description: 30-80 字, 至少包含主体、景别、镜头运动、光线/色调氛围
- product_shot: 无产品写 null; 有产品时包含 in_frame、product_visible_pct、product_held_or_used、shot_language、lighting_treatment
- on_screen_text: 字幕 + 屏幕特效文字逐字记录, 多行用 \n 分隔, 无文字写空字符串
- audio_narration: 旁白/对话/口播逐字记录, 无人声写空字符串, 纯背景乐写 "[BGM only]"
- narrative_role: 只能从下方枚举值中选择主导角色
- why_viral_reason: 50-150 字, 至少覆盖 2 个层面 (钩子/节奏/信息密度/情绪/转化/可复制), 禁止空话
- overall_pattern.hook_strategy: 30-80 字, 总结前 3 秒钩子策略
- overall_pattern.hero_moment_sec: 整条视频爆点最高时刻秒数
- overall_pattern.narrative_arc: 用 → 串联整条叙事弧线
- overall_pattern.viral_drivers_top3: 3 条最关键爆点驱动力, 每条 20-50 字, 按重要性降序
- overall_pattern.replicable_template: 50-150 字, 说明 GPT Image 2 需要出的 keyframe 与 Seedance 2.0 i2v 复刻方式

【narrative_role 枚举值】
- hook: 前 3 秒钩子
- pain_point: 痛点共情
- product_intro: 产品介绍
- selling_point: 卖点强调
- data_proof: 数据砸脸
- usage_demo: 使用演示
- testimonial: 背书
- cta: 转化引导
- closing: 收尾

【why_viral_reason 写作要求】
50-150 字, 至少覆盖 2 个层面 (钩子/节奏/信息密度/情绪/转化/可复制), 言之有物。

请开始分析。
```

## 单镜头 8 字段

| 字段 | 类型 | 要求 |
|---|---|---|
| `shot_index` | int | 从 0 开始递增。同一镜头内微小推拉摇移仍算一个 shot, 真正 cut 才升序。 |
| `timestamp_sec` | float | 镜头开始秒数, 保留 1 位小数, 第 0 镜头必须是 0.0。 |
| `duration_sec` | float | 镜头时长, 保留 1 位小数; `timestamp_sec + duration_sec` 应近似等于下一镜开始, 容差 ±0.3s。 |
| `scene_description` | string | 30-80 字客观描述, 至少包含主体、景别、镜头运动、光线/色调氛围。 |
| `product_shot` | object \| null | 无产品写 `null`; 有产品时估 `product_visible_pct`, 并写持有/使用状态、镜头语言、光线处理。 |
| `on_screen_text` | string | 字幕 + 屏幕特效文字 verbatim; 多行用 `\n`; 无文字写 `""`。 |
| `audio_narration` | string | 旁白/对话/口播 verbatim; 无人声写 `""`, 纯背景乐写 `"[BGM only]"`。 |
| `narrative_role` | enum | 只能取 `hook` / `pain_point` / `product_intro` / `selling_point` / `data_proof` / `usage_demo` / `testimonial` / `cta` / `closing`。 |
| `why_viral_reason` | string | 50-150 字, 至少覆盖钩子/节奏/信息密度/情绪/转化/可复制中的 2 层, 禁止空话。 |

## `product_shot` 示例

```json
{
  "in_frame": true,
  "product_visible_pct": 0.6,
  "product_held_or_used": "held",
  "shot_language": "推近 logo",
  "lighting_treatment": "顶光打瓶身高光"
}
```

## 顶层 `overall_pattern`

| 字段 | 类型 | 要求 |
|---|---|---|
| `hook_strategy` | string | 30-80 字, 说明整条视频前 3 秒的钩子策略。 |
| `hero_moment_sec` | float | 整条视频爆点最高、最可能被截图/留存/转发的秒数。 |
| `narrative_arc` | string | 用 `→` 串联各阶段, 如 `钩子 → 痛点共情 → 成分硬核 → 数据砸脸 → CTA`。 |
| `viral_drivers_top3` | string[3] | 3 条最关键爆点驱动力, 每条 20-50 字, 按重要性降序。 |
| `replicable_template` | string | 50-150 字, 直接告诉下游 Grok translator 需要 GPT Image 2 出哪些 keyframe, Seedance 2.0 如何 i2v。 |

## why_viral_reason 写作框架

| 层面 | 触发器 |
|---|---|
| 钩子层 | 前 3 秒视觉冲击/文字钩子/认知反差/痛点闪现 |
| 节奏层 | 卡点切换/字幕进出节奏/镜头停留时长是否符合信息消化 |
| 信息密度层 | 单镜信息饱和度 (画面+字幕+旁白叠加)/特效强化 |
| 情绪层 | 表情张力/微动作/语气词节奏 |
| 转化层 | CTA 强度/紧迫感构建/价格锚定 |
| 可复制层 | 这一镜的拍法是否可被我方 GPT Image 2 + Seedance 复刻 |

## 关键行为

- **video-only**: `appliesTo: ["video"]`, 传音频会被 CLI 拦下。
- **保留画面**: `audioOnly: false`, Ark 收到 `video_url`, 画面 + 音频共同进入模型。
- **输出直写 schema**: `marketing-storyboard-extract.json` 写 storyboard schema 本体, 不是通用 wrapper; `marketing-storyboard-extract.txt` 写 markdown 表格 + `overall_pattern`。
- **不调真 API 的 mock 自测**: 只验证 task 注册、prompt/schema 字段、mock JSON parse 与 markdown 渲染。

## CLI

```bash
bun run {baseDir}/scripts/main.ts \
  --task marketing-storyboard-extract \
  --url "https://example.com/douyin_video.mp4" --type video \
  --out-dir ./out/marketing-storyboard
```
