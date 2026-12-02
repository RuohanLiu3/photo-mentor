import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus } from "lucide-react";
import PortraitExample from "../components/coach/PortraitExample";
import PortraitDiagrams from "../components/coach/PortraitDiagrams";
import type { PortraitPlan } from "../portrait";
import {
  portraitEndpoint,
  preparePortrait,
  requestPlan,
  requestReference,
  PortraitRequestError,
} from "../portraitClient";
import "../portrait.css";

type Device = "phone" | "camera";
type Phase = "idle" | "reading" | "planning" | "rendering";
type Availability = "checking" | "ready" | "offline" | "setup";

export default function PortraitPage({
  initialDevice,
  initialGear,
}: {
  initialDevice: Device;
  initialGear: string;
}) {
  const [device, setDevice] = useState<Device>(initialDevice);
  const [gear, setGear] = useState(initialGear);
  const [photo, setPhoto] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [plan, setPlan] = useState<PortraitPlan | null>(null);
  const [reference, setReference] = useState("");
  const [ticket, setTicket] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<"dark" | "blur" | "">("");
  const [service, setService] = useState<Availability>(
    portraitEndpoint ? "checking" : "setup",
  );
  const [check, setCheck] = useState(0);
  const operation = useRef<AbortController | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const cameraPicker = useRef<HTMLInputElement>(null);
  useEffect(() => () => operation.current?.abort(), []);
  useEffect(() => {
    if (!portraitEndpoint) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => abort.abort("timeout"), 95_000);
    setService("checking");
    fetch(portraitEndpoint + "/status", {
      signal: abort.signal,
      cache: "no-store",
      credentials: "omit",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (!abort.signal.aborted)
          setService(data?.configured === true ? "ready" : "setup");
      })
      .catch(() => {
        if (!abort.signal.aborted || abort.signal.reason === "timeout")
          setService("offline");
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      abort.abort();
    };
  }, [check]);

  function reset() {
    operation.current?.abort();
    operation.current = null;
    setPlan(null);
    setReference("");
    setTicket("");
    setError("");
    setFeedback("");
    setPhase("idle");
  }
  async function choose(file?: File) {
    if (!file) return;
    reset();
    setPhoto("");
    setPhase("reading");
    const op = new AbortController();
    operation.current = op;
    try {
      const image = await preparePortrait(file);
      if (!op.signal.aborted) setPhoto(image);
    } catch (err) {
      if (!op.signal.aborted)
        setError(err instanceof Error ? err.message : "无法读取照片。");
    } finally {
      if (operation.current === op) {
        operation.current = null;
        setPhase("idle");
      }
    }
  }
  async function generate(existingTicket?: string) {
    if (operation.current || !photo || service !== "ready") return;
    const op = new AbortController();
    operation.current = op;
    const timer = window.setTimeout(() => op.abort("timeout"), 370_000);
    let stage = existingTicket ? "reference" : "plan";
    try {
      setError("");
      let id = existingTicket;
      if (!id) {
        setReference("");
        setPlan(null);
        setFeedback("");
        setTicket("");
        setPhase("planning");
        const data = await requestPlan(
          photo,
          device,
          device === "camera" ? gear.trim() : "",
          op.signal,
        );
        if (op.signal.aborted) return;
        setPlan(data.plan);
        setTicket(data.ticket);
        id = data.ticket;
      }
      stage = "reference";
      setPhase("rendering");
      const result = await requestReference(id, op.signal);
      if (!op.signal.aborted) {
        setReference(result);
        setTicket("");
      }
    } catch (err) {
      if (!op.signal.aborted || op.signal.reason === "timeout") {
        if (err instanceof PortraitRequestError && err.status === 410)
          setTicket("");
        const reason = op.signal.aborted
          ? "等待超时，请稍后再试。"
          : err instanceof TypeError
            ? "网络连接失败，请检查网络。"
            : err instanceof Error
              ? err.message
              : "请稍后重试。";
        setError((stage === "reference" ? "参考成片生成失败。" : "") + reason);
      }
    } finally {
      window.clearTimeout(timer);
      if (operation.current === op) {
        operation.current = null;
        setPhase("idle");
      }
    }
  }
  function cancel() {
    operation.current?.abort();
    operation.current = null;
    setPhase("idle");
    setError("已停止等待。");
  }

  const busy = phase !== "idle";
  return (
    <div className="page portrait-page">
      <header className="portrait-heading">
        <h1>AI 人像导师</h1>
        <p>拍下人物和周围环境，看看在原地能拍出怎样的照片。</p>
      </header>
      <div className="portrait-workspace">
        <section className="portrait-panel portrait-upload" aria-label="现场照">
          <h2>现场照</h2>
          {photo ? (
            <img
              className="portrait-source-photo"
              src={photo}
              alt="所选现场照"
            />
          ) : (
            <div className="portrait-placeholder">
              <Camera size={32} />
              <span>把人物、光源和周围环境一起拍进来</span>
            </div>
          )}
          <div className="portrait-actions">
            <button
              className="button secondary"
              onClick={() => filePicker.current?.click()}
            >
              <ImagePlus size={17} />
              {photo ? "换一张照片" : "选择照片"}
            </button>
            <button
              className="button secondary"
              onClick={() => cameraPicker.current?.click()}
            >
              <Camera size={17} />
              拍一张
            </button>
          </div>
          <input
            type="file"
            ref={filePicker}
            hidden
            accept="image/*"
            aria-label="选择现场照"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            type="file"
            ref={cameraPicker}
            hidden
            accept="image/*"
            capture="environment"
            aria-label="拍摄现场照"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </section>
        <section className="portrait-panel" aria-label="拍摄设置">
          <h2>用什么拍？</h2>
          <div className="portrait-switch" role="group" aria-label="拍摄设备">
            {(["phone", "camera"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                disabled={phase === "reading"}
                onClick={() => {
                  if (d !== device) {
                    reset();
                    setDevice(d);
                  }
                }}
              >
                {d === "phone" ? "手机" : "相机"}
              </button>
            ))}
          </div>
          {device === "camera" && (
            <label className="portrait-field">
              机身和镜头（选填）
              <input
                maxLength={160}
                value={gear}
                placeholder="例如 EOS R50，18–45mm 套头"
                disabled={phase === "reading"}
                onChange={(e) => {
                  reset();
                  setGear(e.target.value);
                }}
              />
            </label>
          )}
          <p className="portrait-note">
            点生成后，网站会把压缩后的照片发给
            OpenAI，生成拍法、参数和参考成片。
          </p>
          <div className="portrait-actions">
            <button
              className="button primary"
              disabled={!photo || busy || service !== "ready"}
              onClick={() => void generate()}
            >
              {plan ? "重新生成方案" : "生成拍摄方案"}
            </button>
            {busy && phase !== "reading" && (
              <button className="button secondary" onClick={cancel}>
                停止等待
              </button>
            )}
          </div>
          <p className="portrait-status" role="status">
            {phase === "reading"
              ? "正在本机处理照片…"
              : phase === "planning"
                ? "正在观察现场，准备机位、姿势和参数…"
                : phase === "rendering"
                  ? "拍法已就绪，正在生成参考成片…"
                  : service === "setup"
                    ? "在线 AI 正在配置中。可先展开下方的窗边人像示例。"
                    : service === "checking"
                      ? "正在连接 AI 服务，首次唤醒可能需要约一分钟。"
                      : service === "offline"
                        ? "暂时连不上 AI 服务，可重试连接。"
                        : ""}
          </p>
          {service === "offline" && (
            <button
              className="button secondary"
              onClick={() => setCheck((c) => c + 1)}
            >
              重试连接
            </button>
          )}
          {error && (
            <p role="alert" className="portrait-error">
              {error}
            </p>
          )}
        </section>
      </div>
      {plan && (
        <section className="portrait-result" aria-label="AI 拍摄方案">
          <header>
            <h2>{plan.title}</h2>
            <p>{plan.observation}</p>
          </header>
          <div className="portrait-results-grid">
            <div className="portrait-panel">
              <h3>AI 参考成片</h3>
              {reference ? (
                <img
                  className="portrait-reference"
                  src={reference}
                  alt={plan.title + " · AI 参考成片"}
                />
              ) : (
                <p>
                  {phase === "rendering"
                    ? "正在按这套拍法生成…"
                    : "可先按右侧指引试拍。"}
                </p>
              )}
              {ticket && !busy && !reference && (
                <button
                  className="button secondary"
                  onClick={() => void generate(ticket)}
                >
                  重试生成参考成片
                </button>
              )}
            </div>
            <div className="portrait-panel portrait-guide">
              <h3>照着拍</h3>
              <dl>
                <dt>摄影师</dt>
                <dd>{plan.camera}</dd>
                <dt>到这里停</dt>
                <dd>{plan.stop}</dd>
                <dt>告诉模特</dt>
                <dd>{plan.pose}</dd>
                <dt>用光</dt>
                <dd>{plan.light}</dd>
              </dl>
            </div>
          </div>
          <PortraitDiagrams plan={plan} />
          <div className="portrait-panel portrait-parameters">
            <h3>{device === "phone" ? "手机" : "相机"}起步参数</h3>
            <dl>
              {plan.settings.map((p, i) => (
                <div key={i}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
            <h4>试拍后怎么调？</h4>
            <div className="portrait-actions">
              {(["dark", "blur"] as const).map((f) => (
                <button
                  key={f}
                  className="button secondary"
                  aria-pressed={feedback === f}
                  onClick={() => setFeedback(f)}
                >
                  {f === "dark" ? "脸偏暗" : "手有拖影"}
                </button>
              ))}
            </div>
            {feedback && <p role="status">{plan[feedback]}</p>}
          </div>
        </section>
      )}
      <PortraitExample />
    </div>
  );
}
