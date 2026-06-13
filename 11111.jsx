import React, { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
// BizAI — AI-платформа для предпринимателей (рабочий прототип)
// ============================================================

const COLORS = {
  sidebar: "#0f172a",
  bg: "#f8fafc",
  card: "#ffffff",
  border: "#e2e8f0",
  accent: "#7c3aed",
  accentDark: "#6d28d9",
  green: "#16a34a",
  red: "#dc2626",
  yellow: "#d97706",
  text: "#0f172a",
  textMuted: "#64748b",
};

const fmt = (n) => {
  if (n === "" || n === null || n === undefined || isNaN(n)) return "—";
  return Number(n).toLocaleString("ru-RU");
};
const rub = (n) => (n === "" || n === null || n === undefined || isNaN(n) ? "—" : `${fmt(Math.round(n))} ₽`);
const pct = (n) => (isNaN(n) || !isFinite(n) ? "—" : `${n.toFixed(1)}%`);

// ---------- API CALL ----------
const callAI = async (systemPrompt, userMessage) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    }),
  });
  if (!response.ok) throw new Error("Ошибка сети при обращении к AI (" + response.status + ")");
  const data = await response.json();
  const textBlock = (data.content || []).find((b) => b.type === "text");
  return textBlock ? textBlock.text : "Пустой ответ от AI.";
};

// ============================================================
// ONBOARDING WIZARD
// ============================================================
function Onboarding({ onFinish }) {
  const [step, setStep] = useState(1);
  const [company, setCompany] = useState({ name: "", industry: "Производство", city: "", employees: "" });
  const [finance, setFinance] = useState({ revenue: "", expenses: "", payroll: "", receivables: "", prevRevenue: "" });
  const [channels, setChannels] = useState([
    { name: "", budget: "", leads: "" },
    { name: "", budget: "", leads: "" },
    { name: "", budget: "", leads: "" },
  ]);
  const [production, setProduction] = useState({
    capacity: 50, ordersDone: "", ordersInProgress: "", ordersOverdue: "", defectRate: "", avgLeadTime: "",
  });

  const profit = Number(finance.revenue || 0) - Number(finance.expenses || 0);

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${COLORS.border}`,
    fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: COLORS.text,
  };
  const labelStyle = { display: "block", fontSize: 13, fontWeight: 600, color: COLORS.text, marginBottom: 6, marginTop: 14 };

  const updateChannel = (i, field, val) => {
    const next = [...channels];
    next[i][field] = val;
    setChannels(next);
  };

  const finish = () => {
    onFinish({
      company, finance,
      channels: channels.filter((c) => c.name.trim() !== ""),
      production,
    });
  };

  const steps = ["О компании", "Финансы", "Маркетинг", "Производство"];

  return (
    <div style={{ minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 640, background: COLORS.card, borderRadius: 16, border: `1px solid ${COLORS.border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.08)", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ padding: "28px 32px 0" }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: COLORS.accent, letterSpacing: -0.5 }}>BizAI</div>
          <div style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 4 }}>Настройка платформы · Шаг {step} из 4</div>
          {/* Progress */}
          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            {steps.map((s, i) => (
              <div key={i} style={{ flex: 1 }}>
                <div style={{ height: 6, borderRadius: 99, background: i + 1 <= step ? COLORS.accent : COLORS.border, transition: "background .3s" }} />
                <div style={{ fontSize: 11, color: i + 1 <= step ? COLORS.accent : COLORS.textMuted, marginTop: 6, fontWeight: i + 1 === step ? 700 : 500 }}>{s}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: "8px 32px 0", minHeight: 320 }}>
          {step === 1 && (
            <>
              <label style={labelStyle}>Название компании</label>
              <input style={inputStyle} placeholder="например, МеталлТех" value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
              <label style={labelStyle}>Отрасль</label>
              <select style={inputStyle} value={company.industry} onChange={(e) => setCompany({ ...company, industry: e.target.value })}>
                {["Производство", "Торговля", "Строительство", "Услуги", "Другое"].map((o) => <option key={o}>{o}</option>)}
              </select>
              <label style={labelStyle}>Город</label>
              <input style={inputStyle} placeholder="Москва" value={company.city} onChange={(e) => setCompany({ ...company, city: e.target.value })} />
              <label style={labelStyle}>Количество сотрудников</label>
              <input style={inputStyle} type="number" placeholder="0" value={company.employees} onChange={(e) => setCompany({ ...company, employees: e.target.value })} />
            </>
          )}

          {step === 2 && (
            <>
              <label style={labelStyle}>Выручка за последний месяц, ₽</label>
              <input style={inputStyle} type="number" placeholder="0" value={finance.revenue} onChange={(e) => setFinance({ ...finance, revenue: e.target.value })} />
              <label style={labelStyle}>Выручка за прошлый месяц, ₽ <span style={{ fontWeight: 400, color: COLORS.textMuted }}>(для % изменения)</span></label>
              <input style={inputStyle} type="number" placeholder="0" value={finance.prevRevenue} onChange={(e) => setFinance({ ...finance, prevRevenue: e.target.value })} />
              <label style={labelStyle}>Расходы за последний месяц, ₽</label>
              <input style={inputStyle} type="number" placeholder="0" value={finance.expenses} onChange={(e) => setFinance({ ...finance, expenses: e.target.value })} />
              <label style={labelStyle}>ФОТ (фонд оплаты труда), ₽</label>
              <input style={inputStyle} type="number" placeholder="0" value={finance.payroll} onChange={(e) => setFinance({ ...finance, payroll: e.target.value })} />
              <label style={labelStyle}>Дебиторская задолженность, ₽ <span style={{ fontWeight: 400, color: COLORS.textMuted }}>(необязательно)</span></label>
              <input style={inputStyle} type="number" placeholder="0" value={finance.receivables} onChange={(e) => setFinance({ ...finance, receivables: e.target.value })} />
              <div style={{ marginTop: 18, padding: "14px 16px", borderRadius: 10, background: profit >= 0 ? "#f0fdf4" : "#fef2f2", border: `1px solid ${profit >= 0 ? "#bbf7d0" : "#fecaca"}` }}>
                <span style={{ fontSize: 13, color: COLORS.textMuted }}>Прибыль (рассчитано): </span>
                <span style={{ fontSize: 18, fontWeight: 800, color: profit >= 0 ? COLORS.green : COLORS.red }}>{rub(profit)}</span>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div style={{ fontSize: 13, color: COLORS.textMuted, marginTop: 16, marginBottom: 8 }}>Добавьте каналы привлечения клиентов. Стоимость заявки считается автоматически.</div>
              <div style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 0.9fr 32px", gap: 8, fontSize: 11, fontWeight: 700, color: COLORS.textMuted, padding: "0 2px 4px" }}>
                <div>Канал</div><div>Бюджет ₽/мес</div><div>Заявок</div><div>Цена</div><div></div>
              </div>
              {channels.map((c, i) => {
                const cpl = Number(c.leads) > 0 ? Number(c.budget) / Number(c.leads) : NaN;
                return (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr 1fr 0.9fr 32px", gap: 8, marginBottom: 8, alignItems: "center" }}>
                    <input style={{ ...inputStyle, padding: "8px 10px" }} placeholder="Яндекс Директ" value={c.name} onChange={(e) => updateChannel(i, "name", e.target.value)} />
                    <input style={{ ...inputStyle, padding: "8px 10px" }} type="number" placeholder="0" value={c.budget} onChange={(e) => updateChannel(i, "budget", e.target.value)} />
                    <input style={{ ...inputStyle, padding: "8px 10px" }} type="number" placeholder="0" value={c.leads} onChange={(e) => updateChannel(i, "leads", e.target.value)} />
                    <div style={{ fontSize: 12, fontWeight: 600, color: COLORS.text }}>{isNaN(cpl) ? "—" : `${fmt(Math.round(cpl))}₽`}</div>
                    <button onClick={() => setChannels(channels.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", color: COLORS.red, cursor: "pointer", fontSize: 18 }}>×</button>
                  </div>
                );
              })}
              <button onClick={() => setChannels([...channels, { name: "", budget: "", leads: "" }])} style={{ marginTop: 4, padding: "8px 14px", borderRadius: 8, border: `1px dashed ${COLORS.accent}`, background: "transparent", color: COLORS.accent, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ Добавить канал</button>
            </>
          )}

          {step === 4 && (
            <>
              <label style={labelStyle}>Загрузка мощностей: <span style={{ color: COLORS.accent, fontWeight: 800 }}>{production.capacity}%</span></label>
              <input type="range" min="0" max="100" value={production.capacity} onChange={(e) => setProduction({ ...production, capacity: Number(e.target.value) })} style={{ width: "100%", accentColor: COLORS.accent }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label style={labelStyle}>Заказов выполнено</label><input style={inputStyle} type="number" placeholder="0" value={production.ordersDone} onChange={(e) => setProduction({ ...production, ordersDone: e.target.value })} /></div>
                <div><label style={labelStyle}>Заказов в работе</label><input style={inputStyle} type="number" placeholder="0" value={production.ordersInProgress} onChange={(e) => setProduction({ ...production, ordersInProgress: e.target.value })} /></div>
                <div><label style={labelStyle}>Просроченных заказов</label><input style={inputStyle} type="number" placeholder="0" value={production.ordersOverdue} onChange={(e) => setProduction({ ...production, ordersOverdue: e.target.value })} /></div>
                <div><label style={labelStyle}>Процент брака, % <span style={{ fontWeight: 400, color: COLORS.textMuted }}>(необяз.)</span></label><input style={inputStyle} type="number" placeholder="0" value={production.defectRate} onChange={(e) => setProduction({ ...production, defectRate: e.target.value })} /></div>
                <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Среднее время выполнения заказа, дней</label><input style={inputStyle} type="number" placeholder="0" value={production.avgLeadTime} onChange={(e) => setProduction({ ...production, avgLeadTime: e.target.value })} /></div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 32px 28px", borderTop: `1px solid ${COLORS.border}`, marginTop: 12 }}>
          <button onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1} style={{ padding: "10px 18px", borderRadius: 8, border: `1px solid ${COLORS.border}`, background: "#fff", color: step === 1 ? COLORS.border : COLORS.text, fontWeight: 600, cursor: step === 1 ? "default" : "pointer", fontSize: 14 }}>Назад</button>
          {step < 4 ? (
            <button onClick={() => setStep(step + 1)} style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: COLORS.accent, color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>Далее →</button>
          ) : (
            <button onClick={finish} style={{ padding: "12px 28px", borderRadius: 10, border: "none", background: COLORS.accent, color: "#fff", fontWeight: 800, cursor: "pointer", fontSize: 15, boxShadow: "0 4px 14px rgba(124,58,237,0.4)" }}>Завершить настройку и открыть платформу</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SHARED UI
// ============================================================
const Card = ({ children, style }) => (
  <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 14, boxShadow: "0 1px 3px rgba(0,0,0,0.1)", padding: 20, ...style }}>{children}</div>
);

const AIButton = ({ onClick, loading, label }) => (
  <button onClick={onClick} disabled={loading} style={{ padding: "9px 16px", borderRadius: 9, border: "none", background: loading ? "#a78bda" : COLORS.accent, color: "#fff", fontWeight: 700, fontSize: 13, cursor: loading ? "default" : "pointer", display: "inline-flex", alignItems: "center", gap: 8 }}>
    {loading ? (<><Spinner /> Анализирую...</>) : label}
  </button>
);

const Spinner = () => (
  <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", display: "inline-block", animation: "bizspin 0.7s linear infinite" }} />
);

// Renders simple markdown-ish AI text
const AIText = ({ text }) => {
  if (!text) return null;
  const lines = text.split("\n");
  return (
    <div style={{ fontSize: 14, lineHeight: 1.65, color: COLORS.text }}>
      {lines.map((ln, i) => {
        const trimmed = ln.trim();
        if (trimmed === "") return <div key={i} style={{ height: 8 }} />;
        // headers
        if (/^#{1,6}\s/.test(trimmed)) {
          const t = trimmed.replace(/^#{1,6}\s/, "");
          return <div key={i} style={{ fontWeight: 800, fontSize: 16, margin: "14px 0 6px", color: COLORS.accent }}>{inline(t)}</div>;
        }
        // bold-only line acting as subheader
        if (/^\*\*[^*]+\*\*:?$/.test(trimmed)) {
          return <div key={i} style={{ fontWeight: 800, fontSize: 15, margin: "12px 0 4px" }}>{trimmed.replace(/\*\*/g, "").replace(/:$/, "")}</div>;
        }
        // bullets
        if (/^[-•*]\s/.test(trimmed)) {
          return <div key={i} style={{ display: "flex", gap: 8, margin: "3px 0" }}><span style={{ color: COLORS.accent, fontWeight: 800 }}>•</span><span>{inline(trimmed.replace(/^[-•*]\s/, ""))}</span></div>;
        }
        // numbered
        if (/^\d+[.)]\s/.test(trimmed)) {
          return <div key={i} style={{ display: "flex", gap: 8, margin: "3px 0" }}><span style={{ color: COLORS.accent, fontWeight: 800 }}>{trimmed.match(/^\d+/)[0]}.</span><span>{inline(trimmed.replace(/^\d+[.)]\s/, ""))}</span></div>;
        }
        return <div key={i} style={{ margin: "3px 0" }}>{inline(trimmed)}</div>;
      })}
    </div>
  );
};
function inline(s) {
  // split on **bold**
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i}>{p.replace(/\*\*/g, "")}</strong> : <span key={i}>{p}</span>);
}

// ============================================================
// EDIT MODAL
// ============================================================
function EditModal({ title, children, onClose, onSave }) {
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 16, padding: 28, width: "100%", maxWidth: 560, maxHeight: "85vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: COLORS.text }}>{title}</h3>
          <button onClick={onClose} style={{ border: "none", background: "transparent", fontSize: 24, color: COLORS.textMuted, cursor: "pointer", lineHeight: 1 }}>×</button>
        </div>
        {children}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 22 }}>
          <button onClick={onClose} style={{ padding: "10px 18px", borderRadius: 8, border: `1px solid ${COLORS.border}`, background: "#fff", fontWeight: 600, cursor: "pointer", fontSize: 14 }}>Отмена</button>
          <button onClick={onSave} style={{ padding: "10px 22px", borderRadius: 8, border: "none", background: COLORS.accent, color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>Сохранить</button>
        </div>
      </div>
    </div>
  );
}
const modalInput = { width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${COLORS.border}`, fontSize: 14, outline: "none", boxSizing: "border-box", marginBottom: 4 };
const modalLabel = { display: "block", fontSize: 13, fontWeight: 600, marginTop: 12, marginBottom: 5, color: COLORS.text };

// ============================================================
// TAB 1 — BUSINESS STATE
// ============================================================
function BusinessState({ data, setData, showError }) {
  const [editBlock, setEditBlock] = useState(null);
  const [aiResults, setAiResults] = useState({});
  const [loading, setLoading] = useState({});

  const f = data.finance, c = data.company, p = data.production;
  const revenue = Number(f.revenue || 0);
  const expenses = Number(f.expenses || 0);
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : NaN;
  const prevRev = Number(f.prevRevenue || 0);
  const revChange = prevRev > 0 ? ((revenue - prevRev) / prevRev) * 100 : null;
  const payrollShare = revenue > 0 ? (Number(f.payroll || 0) / revenue) * 100 : NaN;
  const receivables = Number(f.receivables || 0);
  const receivablesHigh = revenue > 0 && receivables > revenue * 0.15;
  const employees = Number(c.employees || 0);
  const revPerEmp = employees > 0 ? revenue / employees : NaN;
  const avgSalary = employees > 0 ? Number(f.payroll || 0) / employees : NaN;

  const runAI = async (key, system, user) => {
    setLoading((l) => ({ ...l, [key]: true }));
    try {
      const res = await callAI(system, user);
      setAiResults((r) => ({ ...r, [key]: res }));
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading((l) => ({ ...l, [key]: false }));
    }
  };

  // channel efficiency
  const chans = data.channels.map((ch) => ({ ...ch, cpl: Number(ch.leads) > 0 ? Number(ch.budget) / Number(ch.leads) : Infinity }));
  const valid = chans.filter((ch) => isFinite(ch.cpl));
  const best = valid.length ? Math.min(...valid.map((ch) => ch.cpl)) : null;
  const worst = valid.length ? Math.max(...valid.map((ch) => ch.cpl)) : null;

  const statusOk = profit >= 0 && (p.ordersOverdue ? Number(p.ordersOverdue) === 0 : true);

  const summaryCards = [
    { label: "Выручка", value: rub(revenue), change: revChange, color: COLORS.text },
    { label: "Расходы", value: rub(expenses), change: null, color: COLORS.text },
    { label: "Прибыль", value: rub(profit), change: null, color: profit >= 0 ? COLORS.green : COLORS.red },
    { label: "Маржа", value: pct(margin), change: null, color: margin >= 15 ? COLORS.green : margin >= 0 ? COLORS.yellow : COLORS.red },
  ];

  const updateField = (block, field, val) => setData({ ...data, [block]: { ...data[block], [field]: val } });

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: COLORS.text }}>Состояние бизнеса</h1>
          <div style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 4 }}>{c.name || "Компания"} · обновлено сегодня</div>
        </div>
        <span style={{ padding: "6px 14px", borderRadius: 99, fontSize: 13, fontWeight: 700, background: statusOk ? "#f0fdf4" : "#fef2f2", color: statusOk ? COLORS.green : COLORS.red, border: `1px solid ${statusOk ? "#bbf7d0" : "#fecaca"}` }}>
          {statusOk ? "● Бизнес в норме" : "● Требует внимания"}
        </span>
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 20 }}>
        {summaryCards.map((card, i) => (
          <Card key={i} style={{ padding: 18 }}>
            <div style={{ fontSize: 13, color: COLORS.textMuted, fontWeight: 600 }}>{card.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: card.color, marginTop: 6 }}>{card.value}</div>
            {card.change !== null && card.change !== undefined && (
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4, color: card.change >= 0 ? COLORS.green : COLORS.red }}>
                {card.change >= 0 ? "▲" : "▼"} {Math.abs(card.change).toFixed(1)}% к прошлому месяцу
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Marketing block */}
      <Card style={{ marginBottom: 20 }}>
        <BlockHeader title="Маркетинг" onEdit={() => setEditBlock("marketing")} />
        {data.channels.length === 0 ? (
          <Empty text="Каналы не добавлены. Нажмите «Изменить», чтобы внести данные." />
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: "left", color: COLORS.textMuted, fontSize: 12 }}>
                <th style={th}>Канал</th><th style={th}>Бюджет</th><th style={th}>Заявок</th><th style={th}>Стоимость заявки</th><th style={th}>Эффективность</th>
              </tr>
            </thead>
            <tbody>
              {chans.map((ch, i) => {
                const isBest = isFinite(ch.cpl) && ch.cpl === best && valid.length > 1;
                const isWorst = isFinite(ch.cpl) && ch.cpl === worst && valid.length > 1;
                return (
                  <tr key={i} style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <td style={td}>{ch.name}</td>
                    <td style={td}>{rub(Number(ch.budget))}</td>
                    <td style={td}>{fmt(ch.leads)}</td>
                    <td style={{ ...td, fontWeight: 700, color: isBest ? COLORS.green : isWorst ? COLORS.red : COLORS.text }}>{isFinite(ch.cpl) ? rub(ch.cpl) : "—"}</td>
                    <td style={td}>{isBest ? <Tag color={COLORS.green}>★ Лучший</Tag> : isWorst ? <Tag color={COLORS.red}>Дорогой</Tag> : <span style={{ color: COLORS.textMuted }}>—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <div style={{ marginTop: 16 }}>
          <AIButton loading={loading.mkt} label="✨ AI-анализ маркетинга" onClick={() => runAI("mkt",
            "Ты опытный маркетолог-аналитик. Отвечай по-русски, кратко и конкретно, с цифрами.",
            `Проанализируй маркетинговые каналы компании и предложи что оптимизировать, какой бюджет перераспределить. Данные каналов: ${JSON.stringify(data.channels)}. Общая выручка: ${revenue} ₽.`)} />
        </div>
        {aiResults.mkt && <ResultBox><AIText text={aiResults.mkt} /></ResultBox>}
      </Card>

      {/* Finance block */}
      <Card style={{ marginBottom: 20 }}>
        <BlockHeader title="Финансы" onEdit={() => setEditBlock("finance")} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
          <Metric label="Выручка" value={rub(revenue)} />
          <Metric label="Расходы" value={rub(expenses)} />
          <Metric label="Прибыль" value={rub(profit)} color={profit >= 0 ? COLORS.green : COLORS.red} />
          <Metric label="Рентабельность" value={pct(margin)} color={margin >= 15 ? COLORS.green : COLORS.yellow} />
          <Metric label="Доля ФОТ в выручке" value={pct(payrollShare)} color={payrollShare > 40 ? COLORS.red : payrollShare > 25 ? COLORS.yellow : COLORS.green} />
          <Metric label="Дебиторка" value={rub(receivables)} />
        </div>
        {receivablesHigh && (
          <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", color: COLORS.yellow, fontSize: 13, fontWeight: 600 }}>
            ⚠️ Дебиторская задолженность превышает 15% выручки ({pct((receivables / revenue) * 100)}). Стоит ускорить сбор оплат.
          </div>
        )}
        <div style={{ marginTop: 16 }}>
          <AIButton loading={loading.fin} label="✨ AI-анализ финансов" onClick={() => runAI("fin",
            "Ты финансовый директор. Отвечай по-русски, кратко, с конкретными цифрами и выводами.",
            `Проанализируй финансы компании: выручка ${revenue} ₽, расходы ${expenses} ₽, прибыль ${profit} ₽, ФОТ ${f.payroll} ₽, дебиторка ${receivables} ₽, рентабельность ${margin.toFixed(1)}%. Где риски и что улучшить?`)} />
        </div>
        {aiResults.fin && <ResultBox><AIText text={aiResults.fin} /></ResultBox>}
      </Card>

      {/* Production block */}
      <Card style={{ marginBottom: 20 }}>
        <BlockHeader title="Производство" onEdit={() => setEditBlock("production")} />
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: COLORS.textMuted, fontWeight: 600 }}>Загрузка мощностей</span>
            <span style={{ fontWeight: 800, color: COLORS.accent }}>{p.capacity}%</span>
          </div>
          <div style={{ height: 12, borderRadius: 99, background: COLORS.border, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${p.capacity}%`, background: p.capacity > 85 ? COLORS.red : p.capacity > 60 ? COLORS.green : COLORS.yellow, transition: "width .4s" }} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
          <Metric label="Выполнено" value={fmt(p.ordersDone)} />
          <Metric label="В работе" value={fmt(p.ordersInProgress)} />
          <Metric label="Просрочено" value={fmt(p.ordersOverdue)} color={Number(p.ordersOverdue) > 0 ? COLORS.red : COLORS.green} />
          <Metric label="Срок заказа" value={p.avgLeadTime ? `${p.avgLeadTime} дн.` : "—"} />
        </div>
        {Number(p.ordersOverdue) > 0 && (
          <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: COLORS.red, fontSize: 13, fontWeight: 600 }}>
            🔴 {p.ordersOverdue} просроченных заказов — это репутационный и финансовый риск. Нужен разбор причин.
          </div>
        )}
        <div style={{ marginTop: 16 }}>
          <AIButton loading={loading.prod} label="✨ AI-анализ производства" onClick={() => runAI("prod",
            "Ты эксперт по производственным процессам. Отвечай по-русски, кратко и практично.",
            `Проанализируй производство: загрузка мощностей ${p.capacity}%, выполнено ${p.ordersDone}, в работе ${p.ordersInProgress}, просрочено ${p.ordersOverdue}, брак ${p.defectRate}%, срок заказа ${p.avgLeadTime} дней. Что оптимизировать?`)} />
        </div>
        {aiResults.prod && <ResultBox><AIText text={aiResults.prod} /></ResultBox>}
      </Card>

      {/* Team block */}
      <Card style={{ marginBottom: 20 }}>
        <BlockHeader title="Команда" onEdit={() => setEditBlock("team")} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
          <Metric label="Сотрудников" value={fmt(employees)} />
          <Metric label="Выработка на сотрудника" value={rub(revPerEmp)} />
          <Metric label="Средняя зарплата" value={rub(avgSalary)} />
        </div>
        <div style={{ marginTop: 16 }}>
          <AIButton loading={loading.team} label="✨ AI-анализ команды" onClick={() => runAI("team",
            "Ты HR и операционный консультант. Отвечай по-русски, кратко и по делу.",
            `Проанализируй эффективность команды: ${employees} сотрудников, выручка ${revenue} ₽, выработка на сотрудника ${isFinite(revPerEmp) ? Math.round(revPerEmp) : "—"} ₽, средняя зарплата ${isFinite(avgSalary) ? Math.round(avgSalary) : "—"} ₽, ФОТ ${f.payroll} ₽. Эффективна ли команда, что улучшить?`)} />
        </div>
        {aiResults.team && <ResultBox><AIText text={aiResults.team} /></ResultBox>}
      </Card>

      {/* ===== EDIT MODALS ===== */}
      {editBlock === "marketing" && (
        <EditModal title="Изменить: Маркетинг" onClose={() => setEditBlock(null)} onSave={() => setEditBlock(null)}>
          <MarketingEditor channels={data.channels} setChannels={(ch) => setData({ ...data, channels: ch })} />
        </EditModal>
      )}
      {editBlock === "finance" && (
        <EditModal title="Изменить: Финансы" onClose={() => setEditBlock(null)} onSave={() => setEditBlock(null)}>
          {[["revenue", "Выручка, ₽"], ["prevRevenue", "Выручка прошлый месяц, ₽"], ["expenses", "Расходы, ₽"], ["payroll", "ФОТ, ₽"], ["receivables", "Дебиторка, ₽"]].map(([k, lbl]) => (
            <div key={k}><label style={modalLabel}>{lbl}</label><input style={modalInput} type="number" value={f[k]} onChange={(e) => updateField("finance", k, e.target.value)} /></div>
          ))}
        </EditModal>
      )}
      {editBlock === "production" && (
        <EditModal title="Изменить: Производство" onClose={() => setEditBlock(null)} onSave={() => setEditBlock(null)}>
          <label style={modalLabel}>Загрузка мощностей: {p.capacity}%</label>
          <input type="range" min="0" max="100" value={p.capacity} onChange={(e) => updateField("production", "capacity", Number(e.target.value))} style={{ width: "100%", accentColor: COLORS.accent }} />
          {[["ordersDone", "Выполнено заказов"], ["ordersInProgress", "В работе"], ["ordersOverdue", "Просрочено"], ["defectRate", "Брак, %"], ["avgLeadTime", "Срок заказа, дней"]].map(([k, lbl]) => (
            <div key={k}><label style={modalLabel}>{lbl}</label><input style={modalInput} type="number" value={p[k]} onChange={(e) => updateField("production", k, e.target.value)} /></div>
          ))}
        </EditModal>
      )}
      {editBlock === "team" && (
        <EditModal title="Изменить: Команда" onClose={() => setEditBlock(null)} onSave={() => setEditBlock(null)}>
          <label style={modalLabel}>Количество сотрудников</label>
          <input style={modalInput} type="number" value={c.employees} onChange={(e) => updateField("company", "employees", e.target.value)} />
          <label style={modalLabel}>ФОТ, ₽</label>
          <input style={modalInput} type="number" value={f.payroll} onChange={(e) => updateField("finance", "payroll", e.target.value)} />
        </EditModal>
      )}
    </div>
  );
}

function MarketingEditor({ channels, setChannels }) {
  const upd = (i, field, val) => { const n = [...channels]; n[i][field] = val; setChannels(n); };
  return (
    <div>
      {channels.map((c, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 30px", gap: 8, marginBottom: 8, alignItems: "center" }}>
          <input style={{ ...modalInput, marginBottom: 0 }} placeholder="Канал" value={c.name} onChange={(e) => upd(i, "name", e.target.value)} />
          <input style={{ ...modalInput, marginBottom: 0 }} type="number" placeholder="Бюджет" value={c.budget} onChange={(e) => upd(i, "budget", e.target.value)} />
          <input style={{ ...modalInput, marginBottom: 0 }} type="number" placeholder="Заявок" value={c.leads} onChange={(e) => upd(i, "leads", e.target.value)} />
          <button onClick={() => setChannels(channels.filter((_, idx) => idx !== i))} style={{ border: "none", background: "transparent", color: COLORS.red, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>
      ))}
      <button onClick={() => setChannels([...channels, { name: "", budget: "", leads: "" }])} style={{ marginTop: 6, padding: "8px 14px", borderRadius: 8, border: `1px dashed ${COLORS.accent}`, background: "transparent", color: COLORS.accent, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ Добавить канал</button>
    </div>
  );
}

const th = { padding: "8px 10px", fontWeight: 700 };
const td = { padding: "10px 10px" };
const BlockHeader = ({ title, onEdit }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: COLORS.text }}>{title}</h2>
    <button onClick={onEdit} style={{ padding: "6px 12px", borderRadius: 8, border: `1px solid ${COLORS.border}`, background: "#fff", color: COLORS.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>✏️ Изменить</button>
  </div>
);
const Metric = ({ label, value, color }) => (
  <div style={{ padding: "12px 14px", borderRadius: 10, background: COLORS.bg, border: `1px solid ${COLORS.border}` }}>
    <div style={{ fontSize: 12, color: COLORS.textMuted, fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: 17, fontWeight: 800, color: color || COLORS.text, marginTop: 3 }}>{value}</div>
  </div>
);
const Tag = ({ children, color }) => <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 12, fontWeight: 700, background: color + "18", color }}>{children}</span>;
const Empty = ({ text }) => <div style={{ padding: "20px", textAlign: "center", color: COLORS.textMuted, fontSize: 14 }}>{text}</div>;
const ResultBox = ({ children }) => <div style={{ marginTop: 16, padding: 18, borderRadius: 12, background: "#faf5ff", border: "1px solid #e9d5ff" }}>{children}</div>;

// ============================================================
// TAB 2 — GROWTH POINTS
// ============================================================
function GrowthPoints({ data, showError }) {
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const [result, setResult] = useState("");

  const run = async () => {
    setLoading(true);
    setResult("");
    const texts = ["Анализируем маркетинг...", "Проверяем финансы...", "Считаем эффективность команды...", "Ищем точки роста...", "Формируем SWOT-анализ..."];
    let idx = 0;
    setLoadingText(texts[0]);
    const interval = setInterval(() => { idx = (idx + 1) % texts.length; setLoadingText(texts[idx]); }, 1400);
    try {
      const system = `Ты опытный бизнес-консультант. Проведи полный анализ компании и найди конкретные точки роста. Данные компании:
${JSON.stringify(data)}
Найди 5 конкретных точек роста. Для каждой: название, описание проблемы/возможности, конкретный план из 3-4 шагов, ожидаемый финансовый эффект в рублях, срок реализации. Также сделай SWOT-анализ. Отвечай на русском языке структурированно.`;
      const res = await callAI(system, "Проведи полный анализ и дай результат.");
      setResult(res);
    } catch (e) {
      showError(e.message);
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: COLORS.text }}>Точки роста</h1>
      <div style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 4, marginBottom: 24 }}>Полный AI-анализ вашего бизнеса и конкретные рекомендации по росту</div>

      {!result && !loading && (
        <Card style={{ textAlign: "center", padding: 48 }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>🚀</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: COLORS.text, marginBottom: 8 }}>Найдём, где спрятан ваш рост</div>
          <div style={{ color: COLORS.textMuted, fontSize: 14, maxWidth: 420, margin: "0 auto 22px" }}>AI проанализирует все данные компании и найдёт 5 конкретных точек роста с планом и финансовым эффектом.</div>
          <button onClick={run} style={{ padding: "14px 28px", borderRadius: 11, border: "none", background: COLORS.accent, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(124,58,237,0.4)" }}>🔍 Запустить полный анализ бизнеса</button>
        </Card>
      )}

      {loading && (
        <Card style={{ textAlign: "center", padding: 56 }}>
          <div style={{ width: 48, height: 48, border: `4px solid ${COLORS.border}`, borderTopColor: COLORS.accent, borderRadius: "50%", margin: "0 auto 20px", animation: "bizspin 0.8s linear infinite" }} />
          <div style={{ fontSize: 16, fontWeight: 700, color: COLORS.accent }}>{loadingText}</div>
          <div style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 8 }}>Это займёт 10–20 секунд</div>
        </Card>
      )}

      {result && (
        <div>
          <Card style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Результаты анализа</h2>
              <button onClick={run} style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${COLORS.border}`, background: "#fff", color: COLORS.textMuted, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>↻ Запустить заново</button>
            </div>
            <AIText text={result} />
          </Card>
        </div>
      )}
    </div>
  );
}

// ============================================================
// TAB 3 — AI ADVISOR (CHAT)
// ============================================================
function Advisor({ data, showError }) {
  const c = data.company, f = data.finance;
  const revenue = Number(f.revenue || 0), expenses = Number(f.expenses || 0);
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const overdue = Number(data.production.ordersOverdue || 0);

  const greeting = `Привет! Я знаю всё о ${c.name || "вашей компании"}. Выручка — ${rub(revenue)}, прибыль — ${rub(profit)} (${margin.toFixed(1)}%).${overdue > 0 ? ` Вижу ${overdue} просроченных заказов — стоит обсудить.` : ""} Что хочешь обсудить?`;

  const [messages, setMessages] = useState([{ role: "assistant", content: greeting }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const system = `Ты персональный AI бизнес-советник. Данные компании клиента:
${JSON.stringify(data)}
Отвечай по-русски, конкретно и кратко. Давай практичные советы с цифрами. Будь как опытный бизнес-партнёр, который знает все цифры этого бизнеса.`;

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    const newMsgs = [...messages, { role: "user", content: msg }];
    setMessages(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const res = await callAI(system, msg);
      setMessages([...newMsgs, { role: "assistant", content: res }]);
    } catch (e) {
      showError(e.message);
      setMessages([...newMsgs, { role: "assistant", content: "Не удалось получить ответ. Попробуйте ещё раз." }]);
    } finally {
      setLoading(false);
    }
  };

  const quick = ["Где теряем деньги?", "Что сделать сегодня?", "Анализ маркетинга", "Как вырасти на 30%?"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 48px)" }}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: COLORS.text }}>AI-советник</h1>
        <div style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 4 }}>Персональный консультант, знающий все цифры вашего бизнеса</div>
      </div>

      <Card style={{ flex: 1, display: "flex", flexDirection: "column", padding: 0, overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 14 }}>
              <div style={{ maxWidth: "78%", padding: "12px 16px", borderRadius: 14, background: m.role === "user" ? COLORS.accent : COLORS.bg, color: m.role === "user" ? "#fff" : COLORS.text, border: m.role === "user" ? "none" : `1px solid ${COLORS.border}`, fontSize: 14, lineHeight: 1.55 }}>
                {m.role === "user" ? m.content : <AIText text={m.content} />}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 14 }}>
              <div style={{ padding: "12px 16px", borderRadius: 14, background: COLORS.bg, border: `1px solid ${COLORS.border}`, color: COLORS.textMuted, fontSize: 14, display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ width: 14, height: 14, border: `2px solid ${COLORS.border}`, borderTopColor: COLORS.accent, borderRadius: "50%", display: "inline-block", animation: "bizspin 0.7s linear infinite" }} /> Думаю...
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>

        {/* Quick buttons */}
        <div style={{ padding: "0 20px 12px", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {quick.map((q) => (
            <button key={q} onClick={() => send(q)} disabled={loading} style={{ padding: "7px 13px", borderRadius: 99, border: `1px solid ${COLORS.border}`, background: "#fff", color: COLORS.accent, fontSize: 13, fontWeight: 600, cursor: loading ? "default" : "pointer" }}>{q}</button>
          ))}
        </div>

        {/* Input */}
        <div style={{ padding: 16, borderTop: `1px solid ${COLORS.border}`, display: "flex", gap: 10 }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Спросите что-нибудь о вашем бизнесе..." style={{ flex: 1, padding: "12px 16px", borderRadius: 10, border: `1px solid ${COLORS.border}`, fontSize: 14, outline: "none" }} />
          <button onClick={() => send()} disabled={loading} style={{ padding: "12px 22px", borderRadius: 10, border: "none", background: COLORS.accent, color: "#fff", fontWeight: 700, fontSize: 14, cursor: loading ? "default" : "pointer" }}>Отправить</button>
        </div>
      </Card>
    </div>
  );
}

// ============================================================
// TAB 4 — INTEGRATIONS
// ============================================================
function Integrations({ showError }) {
  const services = ["1С Бухгалтерия", "Bitrix24 / AmoCRM", "Яндекс Директ", "VK Реклама", "Яндекс Метрика", "Тинькофф Бизнес", "МойСклад", "Google Analytics"];
  const [selected, setSelected] = useState({});
  const [other, setOther] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  const toggle = (s) => setSelected({ ...selected, [s]: !selected[s] });

  const run = async () => {
    const chosen = [...services.filter((s) => selected[s]), ...(other.trim() ? [other.trim()] : [])];
    if (chosen.length === 0) { showError("Выберите хотя бы один сервис"); return; }
    setLoading(true);
    setResult("");
    try {
      const system = `Ты технический консультант. Пользователь разработал AI-платформу для бизнеса на React с Anthropic API. Сейчас данные вводятся вручную. Выбранные сервисы для интеграции: ${chosen.join(", ")}.

Напиши подробную практическую инструкцию для НЕ-технического человека:
1. Что такое API и зачем это нужно (простыми словами)
2. По каждому выбранному сервису: что даёт интеграция, как найти API-ключ, сколько стоит, что сказать разработчику
3. В каком порядке подключать (с чего начать)
4. Сколько стоит нанять разработчика для каждой интеграции
5. Итоговая дорожная карта на 3 месяца

Отвечай на русском, простым языком, без технического жаргона.`;
      const res = await callAI(system, "Сгенерируй инструкцию по интеграции выбранных сервисов.");
      setResult(res);
    } catch (e) {
      showError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: COLORS.text }}>Подключение реальных данных</h1>
      <div style={{ color: COLORS.textMuted, fontSize: 14, marginTop: 4, marginBottom: 24, maxWidth: 600 }}>Сейчас вы используете данные, введённые вручную. Подключите ваши сервисы для автоматического обновления.</div>

      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800 }}>Какие сервисы вы используете?</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
          {services.map((s) => (
            <label key={s} onClick={() => toggle(s)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, border: `1.5px solid ${selected[s] ? COLORS.accent : COLORS.border}`, background: selected[s] ? "#faf5ff" : "#fff", cursor: "pointer", transition: "all .15s" }}>
              <span style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${selected[s] ? COLORS.accent : COLORS.border}`, background: selected[s] ? COLORS.accent : "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 800 }}>{selected[s] ? "✓" : ""}</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.text }}>{s}</span>
            </label>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Другое (укажите сервис)" style={{ width: "100%", padding: "11px 14px", borderRadius: 10, border: `1px solid ${COLORS.border}`, fontSize: 14, outline: "none", boxSizing: "border-box" }} />
        </div>
        <div style={{ marginTop: 18 }}>
          <button onClick={run} disabled={loading} style={{ padding: "13px 26px", borderRadius: 11, border: "none", background: loading ? "#a78bda" : COLORS.accent, color: "#fff", fontWeight: 800, fontSize: 15, cursor: loading ? "default" : "pointer", display: "inline-flex", alignItems: "center", gap: 10 }}>
            {loading ? (<><Spinner /> Генерирую инструкцию...</>) : "🔌 Сгенерировать инструкцию по интеграции"}
          </button>
        </div>
      </Card>

      {loading && (
        <Card style={{ textAlign: "center", padding: 40 }}>
          <div style={{ width: 40, height: 40, border: `4px solid ${COLORS.border}`, borderTopColor: COLORS.accent, borderRadius: "50%", margin: "0 auto 16px", animation: "bizspin 0.8s linear infinite" }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.accent }}>AI готовит персональную инструкцию...</div>
        </Card>
      )}

      {result && (
        <Card>
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800, color: COLORS.accent }}>📋 Ваша инструкция по интеграции</h2>
          <AIText text={result} />
        </Card>
      )}
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("state");
  const [error, setError] = useState("");

  const showError = useCallback((msg) => {
    setError(msg);
    setTimeout(() => setError(""), 3000);
  }, []);

  if (!data) return (
    <>
      <style>{`@keyframes bizspin{to{transform:rotate(360deg)}}`}</style>
      <Onboarding onFinish={(d) => setData(d)} />
    </>
  );

  const menu = [
    { id: "state", icon: "📊", label: "Состояние бизнеса" },
    { id: "growth", icon: "🚀", label: "Точки роста" },
    { id: "advisor", icon: "💬", label: "AI-советник" },
    { id: "integrations", icon: "🔌", label: "Интеграции" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: COLORS.bg, fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <style>{`@keyframes bizspin{to{transform:rotate(360deg)}} *{box-sizing:border-box}`}</style>

      {/* Error toast */}
      {error && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", zIndex: 200, padding: "12px 22px", borderRadius: 10, background: COLORS.red, color: "#fff", fontWeight: 600, fontSize: 14, boxShadow: "0 6px 20px rgba(220,38,38,0.4)" }}>⚠️ {error}</div>
      )}

      {/* Sidebar */}
      <div style={{ width: 240, minWidth: 240, background: COLORS.sidebar, padding: "24px 16px", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: COLORS.accent, letterSpacing: -0.5, padding: "0 8px" }}>BizAI</div>
        <div style={{ fontSize: 13, color: "#94a3b8", padding: "4px 8px 0", fontWeight: 600 }}>{data.company.name || "Компания"}</div>
        <div style={{ fontSize: 11, color: "#475569", padding: "2px 8px 0" }}>{data.company.city} · {data.company.industry}</div>

        <nav style={{ marginTop: 28, display: "flex", flexDirection: "column", gap: 4 }}>
          {menu.map((m) => (
            <button key={m.id} onClick={() => setTab(m.id)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 12px", borderRadius: 10, border: "none", background: tab === m.id ? COLORS.accent : "transparent", color: tab === m.id ? "#fff" : "#cbd5e1", fontSize: 14, fontWeight: tab === m.id ? 700 : 500, cursor: "pointer", textAlign: "left", transition: "all .15s" }}>
              <span style={{ fontSize: 17 }}>{m.icon}</span> {m.label}
            </button>
          ))}
        </nav>

        <div style={{ marginTop: "auto", padding: "12px 8px", fontSize: 11, color: "#475569", lineHeight: 1.5 }}>
          Прототип · данные введены вручную. Подключите интеграции для авто-обновления.
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, padding: 24, overflowY: "auto", maxHeight: "100vh" }}>
        {tab === "state" && <BusinessState data={data} setData={setData} showError={showError} />}
        {tab === "growth" && <GrowthPoints data={data} showError={showError} />}
        {tab === "advisor" && <Advisor data={data} showError={showError} />}
        {tab === "integrations" && <Integrations showError={showError} />}
      </div>
    </div>
  );
}
