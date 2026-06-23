package main

import (
	"encoding/csv"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"time"
)

type indicatorSpec struct {
	ID          string `json:"indicatorId"`
	Name        string `json:"name"`
	Subtitle    string `json:"subtitle"`
	Category    string `json:"category"`
	Unit        string `json:"unit"`
	NativeUnit  string `json:"nativeUnit"`
	UnitMode    string `json:"unitMode"`
	Formula     string `json:"formula"`
	UnitExplanation string `json:"unitExplanation"`
	Frequency   string `json:"frequency"`
	SeriesID    string `json:"seriesId"`
	Source      string `json:"source"`
	SourceURL   string `json:"sourceUrl"`
	IsProxy     bool   `json:"isProxy"`
	Description string `json:"description"`
	Transform   string `json:"-"`
	FetchURL    string `json:"-"`
	RawSource   string `json:"-"`
}

type observation struct {
	IndicatorID     string  `json:"indicatorId"`
	ObservationDate string  `json:"observationDate"`
	Value           float64 `json:"value"`
	NativeValue     *float64 `json:"nativeValue,omitempty"`
	Frequency       string  `json:"frequency"`
	Source          string  `json:"source"`
}

type eventMarker struct {
	EventID     string `json:"eventId"`
	Title       string `json:"title"`
	StartDate   string `json:"startDate"`
	EndDate     string `json:"endDate,omitempty"`
	Category    string `json:"category"`
	Description string `json:"description"`
}

type indicatorSummary struct {
	indicatorSpec
	CoverageStart string  `json:"coverageStart"`
	CoverageEnd   string  `json:"coverageEnd"`
	Points        int     `json:"points"`
	LastValue     float64 `json:"lastValue"`
	NativeLastValue float64 `json:"nativeLastValue"`
	PreviousValue float64 `json:"previousValue"`
	ChangePercent float64 `json:"changePercent"`
}

type dashboardData struct {
	GeneratedAt string             `json:"generatedAt"`
	Summary     map[string]any     `json:"summary"`
	Indicators  []indicatorSummary `json:"indicators"`
	Observations []observation     `json:"observations"`
	Events      []eventMarker      `json:"events"`
}

var indicatorCatalog = []indicatorSpec{
	{ID: "fed_rate", Name: "美元利率", Subtitle: "有效联邦基金利率", Category: "rate", Unit: "%", NativeUnit: "%", UnitMode: "native_non_currency", Formula: "利率不是金额，保留百分比。", UnitExplanation: "美元利率描述资金价格，不是货币金额，不能安全换成人民币。", Frequency: "daily", SeriesID: "DFF", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DFF", Description: "美联储日度利率代理，用于观察美元资金价格。"},
	{ID: "us10y", Name: "美国 10 年期国债收益率", Subtitle: "10Y Treasury", Category: "rate", Unit: "%", NativeUnit: "%", UnitMode: "native_non_currency", Formula: "收益率不是金额，保留百分比。", UnitExplanation: "国债收益率本身就是比率，不能直接折算成人民币。", Frequency: "daily", SeriesID: "DGS10", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DGS10", Description: "美国长端名义利率。"},
	{ID: "us10y_real", Name: "美国 10 年期实际利率", Subtitle: "10Y TIPS Real Yield", Category: "rate", Unit: "%", NativeUnit: "%", UnitMode: "native_non_currency", Formula: "实际利率不是金额，保留百分比。", UnitExplanation: "实际利率是剔除通胀后的收益率概念，不适合换成人民币金额。", Frequency: "daily", SeriesID: "DFII10", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DFII10", Description: "解释黄金走势时优先观察的实际利率。"},
	{ID: "dxy", Name: "美元指数", Subtitle: "广义美元指数代理", Category: "fx", Unit: "index", NativeUnit: "index", UnitMode: "formula_only", Formula: "美元指数不是金额。若想看人民币压力，联动观察 DXY 与 USD/CNY。", UnitExplanation: "指数点位本身不是货币金额，不能直接换成人民币。", Frequency: "daily", SeriesID: "DTWEXBGS", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DTWEXBGS", IsProxy: true, Description: "使用 FRED 的广义美元指数替代传统 DXY，优先保证公开可得性和连续性。"},
	{ID: "usdcny", Name: "USD/CNY", Subtitle: "人民币对美元", Category: "fx", Unit: "CNY", NativeUnit: "CNY", UnitMode: "already_cny", Formula: "1 美元 = USD/CNY 人民币。", UnitExplanation: "这条序列本身就是人民币口径，不需要再换算。", Frequency: "daily", SeriesID: "DEXCHUS", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DEXCHUS", Description: "人民币对一美元的日度汇率。"},
	{ID: "gold", Name: "黄金价格", Subtitle: "黄金月均价", Category: "commodity", Unit: "CNY/g", NativeUnit: "USD/oz", UnitMode: "converted_cny", Formula: "人民币金价(元/克)=美元金价(美元/盎司)×USD/CNY÷31.1035。", UnitExplanation: "已按月度美元金价和同月 USD/CNY 换算为人民币每克。", Frequency: "monthly", Source: "DataHub/World Bank", SourceURL: "https://datahub.io/core/gold-prices", Description: "按月度美元金价换算得到的人民币每克黄金价格。", Transform: "usd_oz_to_cny_g", FetchURL: "https://datahub.io/core/gold-prices/_r/-/data/monthly-processed.csv", RawSource: "datahub"},
	{ID: "wti", Name: "原油价格", Subtitle: "WTI 原油现货", Category: "commodity", Unit: "CNY/bbl", NativeUnit: "USD/bbl", UnitMode: "converted_cny", Formula: "人民币油价(元/桶)=WTI(美元/桶)×USD/CNY。", UnitExplanation: "已按同日 USD/CNY 汇率换算成人民币口径。", Frequency: "daily", SeriesID: "DCOILWTICO", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/DCOILWTICO", Description: "WTI 原油现货日度价格。", Transform: "usd_to_cny"},
	{ID: "nasdaq", Name: "纳斯达克指数", Subtitle: "NASDAQ Composite", Category: "equity", Unit: "pts", NativeUnit: "pts", UnitMode: "formula_only", Formula: "人民币视角收益率=(1+纳指收益率)×(1+USD/CNY 变动率)-1。", UnitExplanation: "指数点位不是货币金额，不能直接换成人民币金额，但可以计算人民币视角收益率。", Frequency: "daily", SeriesID: "NASDAQCOM", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/NASDAQCOM", Description: "美国成长股风险偏好代表指标。"},
	{ID: "csi300", Name: "沪深300", Subtitle: "中国股市代理（月度）", Category: "equity", Unit: "pts", NativeUnit: "pts", UnitMode: "already_rmb_asset", Formula: "人民币视角收益率=沪深300收益率。", UnitExplanation: "A 股本身是人民币资产，直接看指数收益率即可，不需要再做汇率换算。", Frequency: "monthly", SeriesID: "SPASTT01CNM661N", Source: "FRED/OECD", SourceURL: "https://fred.stlouisfed.org/series/SPASTT01CNM661N", IsProxy: true, Description: "公开可得的 26 年中国股市月度代理序列，用于先跑通大盘观察链路。"},
	{ID: "vix", Name: "VIX 恐慌指数", Subtitle: "CBOE VIX", Category: "volatility", Unit: "pts", NativeUnit: "pts", UnitMode: "native_non_currency", Formula: "波动率指数不是金额，保留点位。", UnitExplanation: "VIX 是市场波动率预期指标，不是货币金额。", Frequency: "daily", SeriesID: "VIXCLS", Source: "FRED", SourceURL: "https://fred.stlouisfed.org/series/VIXCLS", Description: "风险厌恶程度代表指标。"},
	{ID: "cn_cpi", Name: "中国 CPI", Subtitle: "同比增速", Category: "macro", Unit: "% YoY", NativeUnit: "% YoY", UnitMode: "native_non_currency", Formula: "同比增速不是金额，保留百分比。", UnitExplanation: "CPI 反映物价变化速度，不是人民币金额。", Frequency: "monthly", SeriesID: "CPALTT01CNM659N", Source: "FRED/OECD", SourceURL: "https://fred.stlouisfed.org/series/CPALTT01CNM659N", Description: "中国居民消费价格指数同比。"},
	{ID: "cn_ppi", Name: "中国 PPI", Subtitle: "同比增速", Category: "macro", Unit: "% YoY", NativeUnit: "% YoY", UnitMode: "native_non_currency", Formula: "同比增速不是金额，保留百分比。", UnitExplanation: "PPI 反映工业品出厂价格变化速度，不是人民币金额。", Frequency: "monthly", SeriesID: "CHNPIEATI01GYM", Source: "FRED/OECD", SourceURL: "https://fred.stlouisfed.org/series/CHNPIEATI01GYM", Description: "中国工业生产者出厂价格指数同比。当前公开源覆盖至 2022 年。"},
}

var macroEvents = []eventMarker{
	{EventID: "dotcom", Title: "互联网泡沫破裂", StartDate: "2000-03-10", EndDate: "2002-10-09", Category: "crisis", Description: "美股科技板块估值回落，风险资产剧烈调整。"},
	{EventID: "gfc", Title: "全球金融危机", StartDate: "2008-09-15", EndDate: "2009-03-09", Category: "crisis", Description: "雷曼破产后信用紧缩升级，全球市场联动下跌。"},
	{EventID: "covid", Title: "新冠疫情冲击", StartDate: "2020-02-20", EndDate: "2020-04-30", Category: "public_health", Description: "全球需求和供给同时受冲击，政策刺激迅速扩张。"},
	{EventID: "fed_hike", Title: "2022 美联储激进加息", StartDate: "2022-03-16", EndDate: "2023-07-26", Category: "policy", Description: "美元流动性收紧，对黄金、股市和汇率形成持续压力。"},
}

func main() {
	minDate := time.Date(time.Now().Year()-26, 1, 1, 0, 0, 0, 0, time.UTC)
	if err := ensureDirectories(); err != nil {
		exitErr(err)
	}

	nativeRowsByIndicator := make(map[string][]observation, len(indicatorCatalog))
	for _, spec := range indicatorCatalog {
		rows, err := syncIndicator(spec, minDate)
		if err != nil {
			exitErr(fmt.Errorf("%s: %w", spec.ID, err))
		}
		nativeRowsByIndicator[spec.ID] = rows
	}

	var all []observation
	var indicators []indicatorSummary
	for _, spec := range indicatorCatalog {
		rows := materializeRows(spec, nativeRowsByIndicator)
		all = append(all, rows...)
		indicators = append(indicators, summarize(spec, rows, nativeRowsByIndicator[spec.ID]))
	}

	slices.SortFunc(all, func(a, b observation) int {
		if a.ObservationDate == b.ObservationDate {
			return strings.Compare(a.IndicatorID, b.IndicatorID)
		}
		return strings.Compare(a.ObservationDate, b.ObservationDate)
	})

	payload := dashboardData{
		GeneratedAt: time.Now().UTC().Format(time.RFC3339),
		Summary: map[string]any{
			"indicatorCount": len(indicators),
			"observationCount": len(all),
			"rangeStart": minDate.Format("2006-01-02"),
			"rangeEnd": time.Now().UTC().Format("2006-01-02"),
			"proxyCount": countProxy(indicators),
			"cnyFriendlyCount": countUnitModes(indicators, "converted_cny", "already_cny", "already_rmb_asset"),
		},
		Indicators:   indicators,
		Observations: all,
		Events:       macroEvents,
	}

	writeJSON("data/curated/dashboard.json", payload)
	writeJSON("public/data/dashboard.json", payload)
	writeJSON("public/data/sync-status.json", payload.Summary)
	writeCombinedCSV("data/curated/observations.csv", all)
	fmt.Printf("同步完成：%d 个指标，%d 条观测值\n", len(indicators), len(all))
}

func syncIndicator(spec indicatorSpec, minDate time.Time) ([]observation, error) {
	url := spec.FetchURL
	if url == "" {
		url = fmt.Sprintf("https://fred.stlouisfed.org/graph/fredgraph.csv?id=%s", spec.SeriesID)
	}
	raw, err := download(url)
	if err != nil {
		return nil, err
	}
	rawSource := spec.RawSource
	if rawSource == "" {
		rawSource = "fred"
	}
	rawPath := filepath.Join("data", "raw", rawSource, spec.ID+".csv")
	if err := os.WriteFile(rawPath, raw, 0o644); err != nil {
		return nil, err
	}

	reader := csv.NewReader(strings.NewReader(string(raw)))
	if _, err := reader.Read(); err != nil {
		return nil, err
	}

	rows := make([]observation, 0, 4096)
	for {
		record, err := reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil || len(record) < 2 {
			continue
		}
		date, err := time.Parse("2006-01-02", strings.TrimSpace(record[0]))
		if err != nil || date.Before(minDate) {
			continue
		}
		valueText := strings.TrimSpace(record[1])
		if valueText == "" || valueText == "." {
			continue
		}
		value, err := strconv.ParseFloat(valueText, 64)
		if err != nil {
			continue
		}
		rows = append(rows, observation{
			IndicatorID:     spec.ID,
			ObservationDate: date.Format("2006-01-02"),
			Value:           value,
			Frequency:       spec.Frequency,
			Source:          spec.Source,
		})
	}
	slices.SortFunc(rows, func(a, b observation) int {
		return strings.Compare(a.ObservationDate, b.ObservationDate)
	})
	return rows, nil
}

func materializeRows(spec indicatorSpec, nativeRowsByIndicator map[string][]observation) []observation {
	nativeRows := nativeRowsByIndicator[spec.ID]
	switch spec.Transform {
	case "usd_to_cny":
		return convertUSDToCNY(nativeRows, nativeRowsByIndicator["usdcny"])
	case "usd_oz_to_cny_g":
		return convertUSDOzToCNYPerGram(nativeRows, nativeRowsByIndicator["usdcny"])
	default:
		return cloneRows(nativeRows)
	}
}

func summarize(spec indicatorSpec, rows []observation, nativeRows []observation) indicatorSummary {
	if len(rows) == 0 {
		return indicatorSummary{indicatorSpec: spec}
	}
	last := rows[len(rows)-1].Value
	prev := rows[max(0, len(rows)-2)].Value
	nativeLast := nativeRows[len(nativeRows)-1].Value
	return indicatorSummary{
		indicatorSpec: spec,
		CoverageStart: rows[0].ObservationDate,
		CoverageEnd:   rows[len(rows)-1].ObservationDate,
		Points:        len(rows),
		LastValue:     last,
		NativeLastValue: nativeLast,
		PreviousValue: prev,
		ChangePercent: changePercent(prev, last),
	}
}

func countProxy(items []indicatorSummary) int {
	total := 0
	for _, item := range items {
		if item.IsProxy {
			total++
		}
	}
	return total
}

func countUnitModes(items []indicatorSummary, modes ...string) int {
	total := 0
	for _, item := range items {
		if slices.Contains(modes, item.UnitMode) {
			total++
		}
	}
	return total
}

func cloneRows(rows []observation) []observation {
	out := make([]observation, len(rows))
	copy(out, rows)
	return out
}

func convertUSDToCNY(rows []observation, fxRows []observation) []observation {
	if len(rows) == 0 || len(fxRows) == 0 {
		return nil
	}
	converted := make([]observation, 0, len(rows))
	fxIndex := 0
	lastFX := 0.0
	for _, row := range rows {
		for fxIndex < len(fxRows) && fxRows[fxIndex].ObservationDate <= row.ObservationDate {
			lastFX = fxRows[fxIndex].Value
			fxIndex++
		}
		if lastFX == 0 {
			continue
		}
		native := row.Value
		converted = append(converted, observation{
			IndicatorID:     row.IndicatorID,
			ObservationDate: row.ObservationDate,
			Value:           native * lastFX,
			NativeValue:     &native,
			Frequency:       row.Frequency,
			Source:          row.Source,
		})
	}
	return converted
}

func convertUSDOzToCNYPerGram(rows []observation, fxRows []observation) []observation {
	if len(rows) == 0 || len(fxRows) == 0 {
		return nil
	}
	converted := make([]observation, 0, len(rows))
	fxIndex := 0
	lastFX := 0.0
	for _, row := range rows {
		for fxIndex < len(fxRows) && fxRows[fxIndex].ObservationDate <= row.ObservationDate {
			lastFX = fxRows[fxIndex].Value
			fxIndex++
		}
		if lastFX == 0 {
			continue
		}
		native := row.Value
		converted = append(converted, observation{
			IndicatorID:     row.IndicatorID,
			ObservationDate: row.ObservationDate,
			Value:           native * lastFX / 31.1035,
			NativeValue:     &native,
			Frequency:       row.Frequency,
			Source:          row.Source,
		})
	}
	return converted
}

func changePercent(previous, current float64) float64 {
	if previous == 0 {
		return 0
	}
	return (current - previous) / previous * 100
}

func ensureDirectories() error {
	paths := []string{"data/raw/fred", "data/raw/datahub", "data/curated", "data/marts", "public/data"}
	for _, path := range paths {
		if err := os.MkdirAll(path, 0o755); err != nil {
			return err
		}
	}
	return nil
}

func download(url string) ([]byte, error) {
	for attempt := 0; attempt < 3; attempt++ {
		output, err := exec.Command("curl", "-Lsf", "--max-time", "45", url).Output()
		if err == nil {
			return output, nil
		}
		time.Sleep(time.Duration(attempt+1) * time.Second)
	}
	return nil, fmt.Errorf("curl download failed: %s", url)
}

func writeJSON(path string, payload any) {
	body, err := json.MarshalIndent(payload, "", "  ")
	if err != nil {
		exitErr(err)
	}
	if err := os.WriteFile(path, body, 0o644); err != nil {
		exitErr(err)
	}
}

func writeCombinedCSV(path string, rows []observation) {
	file, err := os.Create(path)
	if err != nil {
		exitErr(err)
	}
	defer file.Close()
	writer := csv.NewWriter(file)
	defer writer.Flush()
	_ = writer.Write([]string{"indicator_id", "observation_date", "value", "native_value", "frequency", "source"})
	for _, row := range rows {
		native := ""
		if row.NativeValue != nil {
			native = strconv.FormatFloat(*row.NativeValue, 'f', -1, 64)
		}
		_ = writer.Write([]string{row.IndicatorID, row.ObservationDate, strconv.FormatFloat(row.Value, 'f', -1, 64), native, row.Frequency, row.Source})
	}
}

func exitErr(err error) {
	fmt.Fprintln(os.Stderr, err)
	os.Exit(1)
}
