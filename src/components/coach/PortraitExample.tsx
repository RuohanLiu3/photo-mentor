import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import "./PortraitExample.css";

const assetRoot = `${import.meta.env.BASE_URL}portrait-example/`;

const settings = {
  phone: {
    rows: [
      ["镜头", "1× 主摄"],
      ["模式", "普通拍照"],
      ["对焦", "点按靠近镜头的那只眼睛"],
      ["曝光", "从自动曝光开始"],
    ],
    start: "把手机举到眼睛的高度，让杯子和两只手都留在画面里。",
    dark: "点按脸部，把亮度稍微往上调。窗边那侧脸颊仍有皮肤纹理时就停。",
    blur: "让模特再靠近窗光一些。请她把杯子举到胸前停一下，手停稳时按快门。",
  },
  camera: {
    rows: [
      ["模式", "M 档 + 自动 ISO"],
      ["快门", "1/200 秒"],
      ["光圈", "f/2.8，或镜头可用的最大光圈"],
      ["对焦", "人眼对焦，或单点对近眼"],
    ],
    start: "拍一张后放大检查睫毛与杯沿，两处都清楚就保留这组设置。",
    dark: "若机身支持 M 档配合自动 ISO 调曝光补偿，先试 +0.3 EV，再检查亮侧脸颊。也可以请模特把脸稍转向窗光。",
    blur: "如果眼睛清楚、举杯的手有拖影，先把快门调到 1/400 秒，保持自动 ISO，再拍同一个动作。",
  },
};
const issues = {
  start: "准备拍第一张",
  dark: "脸偏暗",
  blur: "手部有拖影",
};

function ExampleFigure({
  image,
  label,
  description,
  width,
  height,
}: {
  image: string;
  label: string;
  description: string;
  width: number;
  height: number;
}) {
  return (
    <figure>
      <img
        src={`${assetRoot}${image}.webp`}
        width={width}
        height={height}
        alt={description}
        loading="lazy"
      />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export default function PortraitExample() {
  const [device, setDevice] = useState<keyof typeof settings>("phone");
  const [issue, setIssue] = useState<keyof typeof issues>("start");
  const fieldId = useId();
  const recommendation = settings[device];
  return (
    <details className="portrait-example">
      <summary>
        <img
          src={`${assetRoot}window-portrait.webp`}
          width="52"
          height="60"
          alt=""
          loading="lazy"
        />
        <span>
          <strong>窗边人像示例</strong>
          <small>查看参考成片、走位、姿势和拍摄参数</small>
        </span>
        <ChevronDown size={20} aria-hidden="true" />
      </summary>
      <div className="portrait-example-body">
        <p>
          这组教学图片由 AI 生成。试着找出两张照片里，木条和人物头部的位置变化。
        </p>
        <div className="portrait-example-gallery">
          <ExampleFigure
            image="window-scene"
            label="现场随手拍"
            description="人物正面站在窗边，背景竖木条恰好与头顶重叠。"
            width={501}
            height={903}
          />
          <ExampleFigure
            image="window-portrait"
            label="参考成片"
            description="摄影师向右挪后收紧取景。人物眼睛看向镜头，双手端杯，头部和木条错开。"
            width={476}
            height={903}
          />
          <div className="portrait-example-guides">
            <ExampleFigure
              image="window-position"
              label="摄影师机位"
              description="俯视图。模特在前方，窗在左侧，摄影师从原机位向自己的右侧挪一步，镜头仍朝向模特。"
              width={458}
              height={415}
            />
            <ExampleFigure
              image="window-pose"
              label="模特动作"
              description="人物肩膀朝窗，双手在胸前捧杯，目光回到镜头。"
              width={458}
              height={470}
            />
          </div>
        </div>
        <p className="portrait-example-instruction">
          看着取景框向右挪，等木条从头后移开就停。请模特把肩膀转向窗户，双手捧杯，眼睛看回镜头。
        </p>
        <section aria-label="示例拍摄参数">
          <div className="portrait-example-controls">
            <h3>起步参数</h3>
            <div
              className="portrait-example-devices"
              role="group"
              aria-label="示例拍摄设备"
            >
              <button
                type="button"
                aria-pressed={device === "phone"}
                onClick={() => setDevice("phone")}
              >
                手机
              </button>
              <button
                type="button"
                aria-pressed={device === "camera"}
                onClick={() => setDevice("camera")}
              >
                相机
              </button>
            </div>
          </div>
          <dl aria-live="polite" className="portrait-example-parameters">
            {recommendation.rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="portrait-example-feedback">
            <label htmlFor={fieldId}>试拍反馈</label>
            <select
              id={fieldId}
              value={issue}
              onChange={(e) => setIssue(e.target.value as keyof typeof issues)}
            >
              {Object.entries(issues).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <p className="portrait-example-cue" aria-live="polite">
            {recommendation[issue]}
          </p>
        </section>
      </div>
    </details>
  );
}
