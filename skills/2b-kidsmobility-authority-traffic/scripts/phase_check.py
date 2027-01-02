#!/usr/bin/env python3
"""
2B Skill phase check — read-only GSC harvest + Workflow 5 consistency trend.

Runs:
  1. Consistency guard (--report-only) via npm run check:2bconsistency:report
  2. GSC Search Analytics API: property daily, 7d/28d query/page/query×page
  3. GSC URL Inspection on a fixed representative URL set
  4. GSC Sitemaps API status
  5. Stores a dated snapshot in <workspace>/.workbuddy/tmp/gsc-2b/<date>/
  6. Compares with the previous snapshot and writes a Chinese phase report
     to <workspace>/.workbuddy/reports/2b-gsc-effect-<date>_zh.md

Never edits code, CMS, sitemap, or deployment. Auth: ADC
~/.config/gcloud/application_default_credentials.json through proxy
http://127.0.0.1:7890, property sc-domain:kidstravellab.com,
header X-Goog-User-Project: sextant-measure.

Criterion (aligned with the 2026-12-23 decision and 2026-12-29 target ladder):
stage gating uses consistency blockers + impressions + B2B query share;
impressions and clicks are BOTH tracked against config/traffic-targets.json,
but a click verdict requires weekly impressions >= the sample-size guard
(300), otherwise 0 clicks has no statistical power.
"""
import datetime
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

WORKSPACE = "/Users/hou/Desktop/kidsmobi"
FRONT = os.path.join(WORKSPACE, "front")
SITE = "sc-domain:kidstravellab.com"
QUOTA_PROJECT = "sextant-measure"
PROXY = "http://127.0.0.1:7890"
ADC_PATH = os.path.expanduser("~/.config/gcloud/application_default_credentials.json")
SNAP_ROOT = os.path.join(WORKSPACE, ".workbuddy/tmp/gsc-2b")
REPORT_DIR = os.path.join(WORKSPACE, ".workbuddy/reports")
TARGETS_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                            "config", "traffic-targets.json")

# Direct-answer generic size queries excluded from B2B growth target (AI Overview).
A1_DIRECT_ANSWER = re.compile(
    r"^(?:bike size chart by age|bike sizes by age|kids bike size chart|"
    r"balance bike size chart|kids bike size|bicycle size chart)", re.I
)
# B2B compliance / specification / recall / procurement intent.
B2B_PATTERN = re.compile(
    r"(?:\bstandard\b|astm|cpsc|iso\s*8098|en\s*71|gb\s*14746|compliance|"
    r"certif|recall|spec(?:ification)?|load\s*limit|weight\s*limit|"
    r"brake|grip\s*reach|42\s*mm|30%|q[-\s]?factor|battery\s*protect|"
    r"remote\s*override|supplier|manufacturer|wholesale|distributor|"
    r"\bbuyer\b|\bqa\b|export|safety\s*data|benchmark|safety\s*standard)",
    re.I,
)
INSPECT_URLS = [
    "https://kidstravellab.com/",
    "https://kidstravellab.com/products/kids-bikes/",
    "https://kidstravellab.com/products/balance-bikes/",
    "https://kidstravellab.com/kids-bike-recalls/",
    "https://kidstravellab.com/kids-bike-safety-standards/",
    "https://kidstravellab.com/transparency/testing-methodology/",
    "https://kidstravellab.com/transparency/certification-lab-notes/",
]


def build_opener():
    return urllib.request.build_opener(
        urllib.request.ProxyHandler({"http": PROXY, "https": PROXY})
    )


def get_token(opener):
    if not os.path.isfile(ADC_PATH):
        raise RuntimeError(f"ADC missing: {ADC_PATH}")
    adc = json.load(open(ADC_PATH, encoding="utf8"))
    data = urllib.parse.urlencode({
        "client_id": adc["client_id"],
        "client_secret": adc["client_secret"],
        "refresh_token": adc["refresh_token"],
        "grant_type": "refresh_token",
    }).encode()
    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token", data=data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    with opener.open(req, timeout=60) as r:
        return json.loads(r.read().decode())["access_token"]


def gsc_call(opener, token, url, body=None, method="GET"):
    headers = {
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json",
        "X-Goog-User-Project": QUOTA_PROJECT,
    }
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    for attempt in range(3):
        try:
            with opener.open(req, timeout=90) as r:
                raw = r.read().decode()
                return json.loads(raw) if raw.strip() else {}
        except Exception as e:
            if attempt == 2:
                raise
            time.sleep(2)


def shift(d, n):
    return (datetime.date.fromisoformat(d) + datetime.timedelta(days=n)).isoformat()


def property_window(daily, start, end):
    """Property-level totals from the GSC date dimension (never mix dimensions)."""
    rows = [r for r in daily if start <= r.get("keys", [""])[0] <= end]
    return {
        "impressions": sum(r.get("impressions", 0) for r in rows),
        "clicks": sum(r.get("clicks", 0) for r in rows),
        "observed_days": len(rows),
    }


def evaluate_targets(targets, cur_w1_prop, prev_w0_prop, cur_w1, cur_c28, cons_now):
    """Determine phase and evaluate exposure/click targets against real GSC data."""
    phases = targets["phases"]
    guard = targets["metric_contract"]["sample_size_guard"]["min_weekly_impressions_for_click_verdict"]
    if isinstance(cons_now, int) and cons_now > 0:
        phase = phases[0]
    elif (cur_w1_prop["impressions"] < phases[2]["weekly_property_impressions_min"]
          or cur_w1["b2b_share"] < phases[2]["weekly_b2b_share_min"]):
        phase = phases[1]
    elif (cur_w1_prop["impressions"] < phases[3]["weekly_property_impressions_min"]
          or cur_w1["b2b_share"] < phases[3]["weekly_b2b_share_min"]):
        phase = phases[2]
    else:
        phase = phases[3]

    def metric(label, actual, target, eligible=True, unit=""):
        if not eligible:
            status = "样本不足（不计判定）"
            rate = None
        elif target == 0:
            status = "观测（无门槛）"
            rate = None
        else:
            rate = round(actual / target, 4)
            status = "达标" if actual >= target else "未达标"
        return {
            "label": label, "actual": actual, "target": target,
            "attainment": rate, "status": status, "unit": unit,
        }

    click_eligible = (cur_w1_prop["impressions"] >= guard
                      and bool(phase.get("click_verdict_eligible")))
    metrics = [
        metric("7 天曝光（property 日数据）", cur_w1_prop["impressions"],
               phase["weekly_property_impressions_min"], unit="imp"),
        metric("7 天点击（property 日数据）", cur_w1_prop["clicks"],
               phase["weekly_property_clicks_min"], eligible=click_eligible, unit="clicks"),
        metric("7 天 2B 决策词曝光（query 维度）", cur_w1["b2b_imp"],
               phase["weekly_b2b_query_impressions_min"], unit="imp"),
        metric("7 天 2B 决策词占比（query 维度）", cur_w1["b2b_share"],
               phase["weekly_b2b_share_min"], unit="share"),
    ]
    return {
        "phase": phase["id"],
        "phase_name": phase["name"],
        "click_verdict_eligible": click_eligible,
        "sample_size_guard": guard,
        "all_targets_met": all(
            m["status"] == "达标" for m in metrics
            if m["status"] in ("达标", "未达标")
            and (m["label"] != "7 天点击（property 日数据）" or click_eligible)
        ),
        "red_line_active": not (isinstance(cons_now, int) and cons_now == 0),
        "metrics": metrics,
        "prev_w0_property": prev_w0_prop,
        "cur_w1_property": cur_w1_prop,
        "c28_b2b_imp": cur_c28["b2b_imp"],
        "c28_b2b_clicks": cur_c28["b2b_clicks"],
    }


def main():
    # GSC data lags ~2-3 days; latest complete day is 2 days before today.
    end = shift(datetime.date.today().isoformat(), -2)
    os.makedirs(SNAP_ROOT, exist_ok=True)
    os.makedirs(REPORT_DIR, exist_ok=True)
    out_dir = os.path.join(SNAP_ROOT, end)
    os.makedirs(out_dir, exist_ok=True)

    # 1. Consistency gate (report-only, read-only)
    try:
        proc = subprocess.run(
            ["npm", "run", "-s", "check:2bconsistency:report"],
            cwd=FRONT, capture_output=True, text=True, timeout=180,
        )
        consistency = json.loads(proc.stdout) if proc.returncode in (0, 1) else {"ok": False, "detail": proc.stderr[-800:]}
    except Exception as e:
        consistency = {"ok": False, "detail": str(e)}

    # 2. GSC harvest
    opener = build_opener()
    token = get_token(opener)
    enc = urllib.parse.quote(SITE, safe="")
    base = f"https://www.googleapis.com/webmasters/v3/sites/{enc}"

    def q(body):
        return gsc_call(opener, token, f"{base}/searchAnalytics/query", body, "POST").get("rows", [])

    w1 = [shift(end, -6), end]
    w0 = [shift(end, -13), shift(end, -7)]
    c28 = [shift(end, -27), end]
    snapshot = {
        "meta": {
            "end": end,
            "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "property": SITE,
            "criterion": "impressions only; clicks recorded as raw data",
        },
        "consistency": consistency,
        "daily": q({"startDate": shift(end, -27), "endDate": end, "dimensions": ["date"], "rowLimit": 100}),
        "w1_query": q({"startDate": w1[0], "endDate": w1[1], "dimensions": ["query"], "rowLimit": 5000}),
        "w1_page": q({"startDate": w1[0], "endDate": w1[1], "dimensions": ["page"], "rowLimit": 5000}),
        "w1_qp": q({"startDate": w1[0], "endDate": w1[1], "dimensions": ["query", "page"], "rowLimit": 15000}),
        "c28_query": q({"startDate": c28[0], "endDate": c28[1], "dimensions": ["query"], "rowLimit": 5000}),
        "c28_page": q({"startDate": c28[0], "endDate": c28[1], "dimensions": ["page"], "rowLimit": 5000}),
        "windows": {"w1": w1, "w0": w0, "c28": c28},
    }
    try:
        snapshot["sitemaps"] = gsc_call(opener, token, f"{base}/sitemaps")
    except Exception as e:
        snapshot["sitemaps_error"] = str(e)

    inspections = []
    for url in INSPECT_URLS:
        try:
            res = gsc_call(
                opener, token,
                "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                {"inspectionUrl": url, "siteUrl": SITE, "languageCode": "en-US"},
                "POST",
            )
            inf = res.get("inspectionResult", {}).get("indexStatusResult", {})
            inspections.append({
                "url": url,
                "coverageState": inf.get("coverageState"),
                "lastCrawlTime": inf.get("lastCrawlTime"),
                "pageFetchState": inf.get("pageFetchState"),
            })
        except Exception as e:
            inspections.append({"url": url, "error": str(e)})
        time.sleep(0.35)
    snapshot["inspection"] = inspections

    with open(os.path.join(out_dir, "snapshot.json"), "w", encoding="utf8") as f:
        json.dump(snapshot, f, ensure_ascii=False, indent=2)

    # 3. Compare with previous snapshot
    prev_dirs = sorted([d for d in os.listdir(SNAP_ROOT) if os.path.isdir(os.path.join(SNAP_ROOT, d)) and d < end])
    prev = None
    if prev_dirs:
        p = os.path.join(SNAP_ROOT, prev_dirs[-1], "snapshot.json")
        if os.path.isfile(p):
            prev = json.load(open(p, encoding="utf8"))

    def bucket(rows):
        a1 = b2b = other = 0
        b2b_clicks = 0
        b2b_terms = []
        for r in rows:
            imp = r.get("impressions", 0)
            clicks = r.get("clicks", 0)
            key = r.get("keys", [""])[0]
            if A1_DIRECT_ANSWER.search(key):
                a1 += imp
            elif B2B_PATTERN.search(key):
                b2b += imp
                b2b_clicks += clicks
                b2b_terms.append((key, imp, clicks))
            else:
                other += imp
        b2b_terms.sort(key=lambda x: -x[1])
        return {
            "total_query_imp": sum(r.get("impressions", 0) for r in rows),
            "total_query_clicks": sum(r.get("clicks", 0) for r in rows),
            "a1_direct_answer_imp": a1,
            "b2b_imp": b2b,
            "b2b_clicks": b2b_clicks,
            "b2b_share": round(b2b / max(1, sum(r.get("impressions", 0) for r in rows)), 4),
            "other_imp": other,
            "top_b2b": b2b_terms[:12],
        }

    cur_w1 = bucket(snapshot["w1_query"])
    cur_c28 = bucket(snapshot["c28_query"])
    prev_w1 = bucket(prev["w1_query"]) if prev else None
    cons_now = consistency.get("counts", {}).get("blocking", "unknown")
    cons_prev = (prev or {}).get("consistency", {}).get("counts", {}).get("blocking", "unknown")

    targets = json.load(open(TARGETS_PATH, encoding="utf8"))
    cur_w1_prop = property_window(snapshot["daily"], w1[0], end)
    prev_w0_prop = property_window(snapshot["daily"], w0[0], w0[1])
    c28_prop = property_window(snapshot["daily"], c28[0], end)
    target_eval = evaluate_targets(targets, cur_w1_prop, prev_w0_prop,
                                   cur_w1, cur_c28, cons_now)

    def fmt_val(m):
        if m["unit"] == "share":
            return f"{m['actual']:.1%} / {m['target']:.1%}"
        if m["unit"] == "imp":
            return f"{m['actual']} / {m['target']} imp"
        return f"{m['actual']} / {m['target']} clicks"

    lines = [
        f"# 2B Skill 流量目标与阶段效果验证（{end}）",
        "",
        "> 只读回收；曝光与点击双目标跟踪，阶段判定 = 一致性门禁 + 曝光 + 2B 占比；点击判定需周曝光 ≥ "
        f"{target_eval['sample_size_guard']}（否则 0 点击无统计功效）。单次请求只是一个样本，窗口不可相加。",
        "",
        "## 1. 口径一致性门禁（工作流 5）",
        f"- 当前阻断项：`{cons_now}`（上次读数：`{cons_prev}`）",
        f"- 覆盖面：`{json.dumps(consistency.get('coverage', {}), ensure_ascii=False)}`",
        f"- 按类分布：`{json.dumps(consistency.get('counts', {}).get('byClass', {}), ensure_ascii=False)}`",
        "",
        f"## 2. 曝光与点击目标达成（当前阶段 {target_eval['phase']} · {target_eval['phase_name']}）",
        f"- 目标定义：`{TARGETS_PATH}`",
        f"- 7 天 property 日数据：曝光 {cur_w1_prop['impressions']}（上期 {prev_w0_prop['impressions']}）/ 点击 {cur_w1_prop['clicks']}（上期 {prev_w0_prop['clicks']}）｜28 天：曝光 {c28_prop['impressions']} / 点击 {c28_prop['clicks']}",
        "| 指标 | 实际 / 目标 | 达成率 | 状态 |",
        "| --- | ---: | ---: | --- |",
    ]
    for m in target_eval["metrics"]:
        rate = "n/a" if m["attainment"] is None else f"{m['attainment']:.0%}"
        lines.append(f"| {m['label']} | {fmt_val(m)} | {rate} | {m['status']} |")
    lines += [
        "",
        f"- 点击判定门槛：周曝光 ≥ {target_eval['sample_size_guard']} 且阶段允许；当前 "
        f"{'具备' if target_eval['click_verdict_eligible'] else '不具备'}统计功效。",
        f"- 红线状态：{'阻断（禁止新榜单/外链触达）' if target_eval['red_line_active'] else '解除'}；"
        f"本期全部目标：{'达标' if target_eval['all_targets_met'] else '未达标'}。",
        "",
        "## 3. GSC imp 分层（7 天窗口 " + f"{w1[0]}→{w1[1]}" + "，query 维度）",
        "| 分层 | 本期 imp | 上期 imp | 占比 |",
        "| --- | ---: | ---: | ---: |",
        f"| query 维度合计 | {cur_w1['total_query_imp']} | {prev_w1['total_query_imp'] if prev_w1 else 'n/a'} | 100% |",
        f"| A1 直答型（不计入增长目标） | {cur_w1['a1_direct_answer_imp']} | {prev_w1['a1_direct_answer_imp'] if prev_w1 else 'n/a'} | {cur_w1['a1_direct_answer_imp']/max(1,cur_w1['total_query_imp']):.1%} |",
        f"| B 可点击型 / 2B 决策词 | {cur_w1['b2b_imp']} | {prev_w1['b2b_imp'] if prev_w1 else 'n/a'} | {cur_w1['b2b_share']:.1%} |",
        f"| 其它 | {cur_w1['other_imp']} | {prev_w1['other_imp'] if prev_w1 else 'n/a'} | {cur_w1['other_imp']/max(1,cur_w1['total_query_imp']):.1%} |",
        "",
        "### 7 天 B2B 决策词 Top（query / imp / clicks）",
    ]
    for term, imp, clicks in cur_w1["top_b2b"]:
        lines.append(f"- `{term}` — imp {imp} / clicks {clicks}")
    lines += [
        "",
        f"## 4. 28 天窗口（{c28[0]}→{c28[1]}）",
        f"- property 日数据：曝光 {c28_prop['impressions']} / 点击 {c28_prop['clicks']}",
        f"- query 维度 imp：{cur_c28['total_query_imp']}；其中 2B 决策词 {cur_c28['b2b_imp']}（{cur_c28['b2b_share']:.1%}）/ 点击 {cur_c28['b2b_clicks']}",
        "",
        "## 5. 代表页抓取与收录",
        "| URL | coverageState | lastCrawlTime |",
        "| --- | --- | --- |",
    ]
    for row in inspections:
        lines.append(f"| {row['url']} | {row.get('coverageState', row.get('error', 'unknown'))} | {row.get('lastCrawlTime', 'n/a')} |")
    lines += [
        "",
        "## 6. 判定与边界",
        "- 口径一致性阻断项归零是发布与触达的前置条件；GSC 效果需 7–28 天窗口连续观察，单次读数不构成趋势。",
        "- 曝光与点击目标按 `config/traffic-targets.json` 阶梯推进；点击仅为目标 KPI，周曝光不足门槛时 0 点击不构成失败判定。",
        "- 若 2B 决策词 imp 连续两期上升且口径门禁为绿，可进入季度基准报告与行业触达；否则只出诊断，不擅自改榜单/FAQ。",
        "- 原始数据：`.workbuddy/tmp/gsc-2b/" + end + "/snapshot.json`",
        "",
    ]
    report_path = os.path.join(REPORT_DIR, f"2b-gsc-effect-{end}_zh.md")
    with open(report_path, "w", encoding="utf8") as f:
        f.write("\n".join(lines))

    print(json.dumps({
        "ok": True,
        "end": end,
        "consistency_blocking": cons_now,
        "prev_consistency_blocking": cons_prev,
        "w1_property_imp": cur_w1_prop["impressions"],
        "w1_property_clicks": cur_w1_prop["clicks"],
        "prev_w0_property_imp": prev_w0_prop["impressions"],
        "prev_w0_property_clicks": prev_w0_prop["clicks"],
        "w1_query_imp": cur_w1["total_query_imp"],
        "w1_b2b_imp": cur_w1["b2b_imp"],
        "w1_b2b_share": cur_w1["b2b_share"],
        "prev_w1_b2b_imp": prev_w1["b2b_imp"] if prev_w1 else None,
        "phase": target_eval["phase"],
        "phase_name": target_eval["phase_name"],
        "click_verdict_eligible": target_eval["click_verdict_eligible"],
        "all_targets_met": target_eval["all_targets_met"],
        "targets": target_eval["metrics"],
        "inspections": len(inspections),
        "report": report_path,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print(json.dumps({"ok": False, "error": str(e)}, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)
