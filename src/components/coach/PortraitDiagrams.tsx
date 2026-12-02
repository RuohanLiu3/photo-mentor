import { useId } from "react";
import type { PortraitPlan } from "../../portrait";
import "./PortraitDiagrams.css";

const cameraPositions = {
  left: { x: 74, y: 139, label: "向左挪" },
  right: { x: 226, y: 139, label: "向右挪" },
  forward: { x: 150, y: 88, label: "向模特靠近" },
  back: { x: 150, y: 185, label: "向后退" },
  stay: { x: 150, y: 139, label: "保持当前机位" },
};
const shoulderLabels = {
  left: "肩朝画面左侧",
  right: "肩朝画面右侧",
  front: "肩正对镜头",
};
const gazeLabels = {
  left: "眼看画面左侧",
  right: "眼看画面右侧",
  front: "眼看镜头",
};
const handLabels = { low: "手自然垂下", waist: "手在腰间", chest: "手在胸前" };
const handPositions = {
  low: { x: 98, y: 178, elbowX: 108, elbowY: 143 },
  waist: { x: 132, y: 150, elbowX: 106, elbowY: 143 },
  chest: { x: 137, y: 109, elbowX: 108, elbowY: 140 },
};

function CameraMark({
  x,
  y,
  current,
}: {
  x: number;
  y: number;
  current?: boolean;
}) {
  const aim = (Math.atan2(150 - x, y - 30) * 180) / Math.PI;
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${aim})`}
      className={current ? "pd-camera pd-camera-origin" : "pd-camera"}
    >
      <rect x="-6" y="-11" width="12" height="7" rx="2" />
      <rect x="-13" y="-6" width="26" height="15" rx="4" />
    </g>
  );
}

function PositionGuide({ plan }: { plan: PortraitPlan }) {
  const uid = useId();
  const target = cameraPositions[plan.move];
  const start = cameraPositions.stay;
  const moving = plan.move !== "stay";
  const horizontal = target.x !== start.x;
  const arrowOffset = horizontal ? Math.sign(target.x - start.x) * 17 : 0;
  const movePath = horizontal
    ? `M ${start.x + arrowOffset} ${start.y + 1} H ${target.x - arrowOffset}`
    : `M ${start.x + 20} ${start.y} V ${target.y}`;
  return (
    <figure>
      <figcaption>
        <h3>机位俯视图</h3>
        <span>左右以摄影师为准</span>
      </figcaption>
      <svg
        viewBox="0 0 300 210"
        role="img"
        aria-label={`人物在上方，${target.label}，镜头朝向模特。${plan.camera}`}
      >
        <defs>
          <marker
            id={`${uid}-move`}
            viewBox="0 0 9 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path
              d="M1 1L7 4 1 7"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.6"
            />
          </marker>
          <marker
            id={`${uid}-aim`}
            viewBox="0 0 9 8"
            refX="7"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path
              d="M1 1L7 4 1 7"
              fill="none"
              stroke="var(--muted)"
              strokeWidth="1.6"
            />
          </marker>
        </defs>
        <path
          d={`M${target.x} ${target.y} L${150 + ((target.x - 150) * 24) / (target.y - 30)} 54`}
          className="pd-sight"
          markerEnd={`url(#${uid}-aim)`}
        />
        <g className="pd-person" transform="translate(150 30)">
          <rect x="-20" y="-2" width="40" height="13" rx="7" />
          <circle cx="0" cy="-2" r="11" />
        </g>
        <text x="179" y="36" className="pd-person-label">
          模特
        </text>
        {moving && (
          <>
            <CameraMark x={start.x} y={start.y} current />
            <path
              d={movePath}
              className="pd-move"
              markerEnd={`url(#${uid}-move)`}
            />
          </>
        )}
        <CameraMark x={target.x} y={target.y} />
      </svg>
      <strong>{target.label}</strong>
      <small>
        {moving ? "空心为原机位，实心为建议机位。" : "实心为当前机位。"}
        虚线指向拍摄对象。
      </small>
    </figure>
  );
}

function PoseGuide({ plan }: { plan: PortraitPlan }) {
  const uid = useId();
  const facing = { left: -1, right: 1, front: 0 };
  const turn = facing[plan.shoulders];
  const look = facing[plan.gaze];
  const hands = handPositions[plan.hands];
  const shoulders = [
    { x: 117 + turn * 9, y: 92 - turn * 3 },
    { x: 183 + turn * 9, y: 92 + turn * 3 },
  ];
  const labels = [
    shoulderLabels[plan.shoulders],
    gazeLabels[plan.gaze],
    handLabels[plan.hands],
  ].join(" · ");
  return (
    <figure>
      <figcaption>
        <h3>模特姿势图</h3>
        <span>从镜头看过去</span>
      </figcaption>
      <svg
        viewBox="0 0 300 210"
        role="img"
        aria-label={`${labels}。${plan.pose}`}
      >
        <defs>
          <marker
            id={`${uid}-eyes`}
            viewBox="0 0 9 8"
            refX="7"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <path
              d="M1 1L7 4 1 7"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.6"
            />
          </marker>
        </defs>
        <g className="pd-body">
          <path
            d={`M${shoulders[0].x} 92 Q130 86 142 82 L142 70 H157 L158 82 Q170 85 ${shoulders[1].x} 92 L173 160 H126 Z`}
          />
          <path d="M128 161 L124 192 M171 161 L176 192" fill="none" />
          <path
            d={`M${142 + turn * 3} 84 Q${151 + turn * 12} 101 ${158 + turn * 3} 84`}
            fill="none"
          />
          <path d="M128 46 Q128 20 149 20 Q172 20 172 46 L171 55 Q165 75 150 76 Q135 75 129 55 Z" />
        </g>
        <g className="pd-face">
          <path d="M135 46 Q139 43 144 46 M156 46 Q161 43 166 46 M144 65 Q150 68 156 65" />
          <circle cx={140 + look * 2} cy="49" r="2" />
          <circle cx={161 + look * 2} cy="49" r="2" />
        </g>
        {look !== 0 && (
          <path
            d={`M${150 + look * 28} 48 h${look * 26}`}
            className="pd-gaze"
            markerEnd={`url(#${uid}-eyes)`}
          />
        )}
        {shoulders.map((shoulder, i) => {
          const elbowX = i === 0 ? hands.elbowX : 300 - hands.elbowX;
          const handX = i === 0 ? hands.x : 300 - hands.x;
          const path = `M${shoulder.x} ${shoulder.y} L${elbowX} ${hands.elbowY} L${handX} ${hands.y}`;
          return (
            <g key={i}>
              <path d={path} className="pd-arm-outline" />
              <path d={path} className="pd-arm" />
              <circle cx={handX} cy={hands.y} r="5" className="pd-hand" />
            </g>
          );
        })}
        <path
          d={`M${shoulders[0].x} ${shoulders[0].y} Q${150 + turn * 12} 102 ${shoulders[1].x} ${shoulders[1].y}`}
          className="pd-shoulders"
        />
        {turn !== 0 && (
          <path
            d={`M${150 + turn * 4} 108 h${turn * 19}`}
            className="pd-gaze"
            markerEnd={`url(#${uid}-eyes)`}
          />
        )}
      </svg>
      <strong>{labels}</strong>
      <small>圆点标出双手高度，虚线标出肩线。</small>
    </figure>
  );
}

export default function PortraitDiagrams({ plan }: { plan: PortraitPlan }) {
  return (
    <div className="portrait-diagrams">
      <PositionGuide plan={plan} />
      <PoseGuide plan={plan} />
    </div>
  );
}
