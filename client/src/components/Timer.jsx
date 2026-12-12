import React from "react";
import { buildStyles, CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { usePreferences } from "../context/PreferencesContext";

function Timer({ timeLeft = 0, totalTime = 60 }) {
  const { isDark } = usePreferences();
  const safeTotal = totalTime > 0 ? totalTime : 60;
  const percentage = Math.max(0, Math.min(100, (timeLeft / safeTotal) * 100));

  return (
    <div className="w-20 h-20">
      <CircularProgressbar
        value={percentage}
        text={`${timeLeft}s`}
        styles={buildStyles({
          textSize: "28px",
          pathColor: "#10b981",
          textColor: "#ef4444",
          trailColor: isDark ? "#334155" : "#e5e7eb",
        })}
      />
    </div>
  );
}

export default Timer;
