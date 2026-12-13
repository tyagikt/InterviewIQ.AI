import React from "react";
import {
  BsPlayFill,
  BsPauseFill,
  BsStopFill,
  BsArrowRepeat,
  BsVolumeUp,
  BsVolumeMute,
} from "react-icons/bs";
import { usePreferences } from "../context/PreferencesContext";
import {
  globalVoiceEngine,
  useVoicePlayerState,
} from "../utils/voiceService";

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

function SoundWave({ active, loading }) {
  const heights = ["h-2", "h-4", "h-5", "h-3.5", "h-2.5"];
  const delays = ["0ms", "120ms", "240ms", "80ms", "180ms"];
  return (
    <div
      className="flex items-center gap-[3px] h-5 px-1"
      aria-hidden="true"
    >
      {heights.map((baseH, idx) => (
        <span
          key={idx}
          style={{
            animationDelay: delays[idx],
            animationDuration: active ? "650ms" : "1200ms",
          }}
          className={`w-[3px] rounded-full transition-all duration-200 ${
            active
              ? `${baseH} bg-emerald-500 animate-bounce`
              : loading
              ? "h-2.5 bg-amber-500 animate-pulse"
              : "h-1.5 bg-gray-300 dark:bg-slate-600"
          }`}
        />
      ))}
    </div>
  );
}

function VoicePlayer({
  text = "",
  lang = "auto",
  compact = false,
  onPlayRequested,
  onPauseRequested,
  onStopRequested,
}) {
  const {
    voiceEnabled,
    voiceMuted,
    setVoiceMuted,
    voiceRate,
    setVoiceRate,
    voiceVolume,
    setVoiceVolume,
    voiceLanguagePreference,
    hinglishNeuralVoice,
    hindiNeuralVoice,
    englishNeuralVoice,
    englishVoiceURI,
    hindiVoiceURI,
    t,
  } = usePreferences();

  const player = useVoicePlayerState();
  const status = player.status;
  const isPlaying = status === "playing";
  const isPaused = status === "paused";
  const isLoading = status === "loading" || status === "retrying";

  const triggerPlay = () => {
    if (onPlayRequested) {
      onPlayRequested();
      return;
    }
    const targetText = text || player.text;
    if (!targetText) return;
    if (isPaused && !text) {
      globalVoiceEngine.resume();
      return;
    }
    if (isPaused && text && text === player.text) {
      globalVoiceEngine.resume();
      return;
    }
    globalVoiceEngine.play({
      text: targetText,
      lang,
      preferences: {
        ignoreDisabled: true,
        voiceEnabled: true,
        voiceMuted: false,
        voiceRate,
        voiceVolume,
        voiceLanguagePreference,
        hinglishNeuralVoice,
        hindiNeuralVoice,
        englishNeuralVoice,
        englishVoiceURI,
        hindiVoiceURI,
      },
    });
  };

  const handlePrimaryToggle = () => {
    if (isPlaying) {
      if (onPauseRequested) {
        onPauseRequested();
      } else {
        globalVoiceEngine.pause();
      }
      return;
    }
    if (isPaused) {
      globalVoiceEngine.resume();
      return;
    }
    triggerPlay();
  };

  const handleStop = () => {
    if (onStopRequested) {
      onStopRequested();
    } else {
      globalVoiceEngine.stop();
    }
  };

  const handleReplay = () => {
    const targetText = text || player.text;
    if (!targetText) return;
    globalVoiceEngine.play({
      text: targetText,
      lang,
      preferences: {
        ignoreDisabled: true,
        voiceEnabled: true,
        voiceMuted: false,
        voiceRate,
        voiceVolume,
        voiceLanguagePreference,
        hinglishNeuralVoice,
        hindiNeuralVoice,
        englishNeuralVoice,
        englishVoiceURI,
        hindiVoiceURI,
      },
    });
  };

  const modeBadge =
    player.detectedMode === "hinglish"
      ? t("voice.modeHinglish")
      : player.detectedMode === "hi"
      ? t("voice.modeHindi")
      : t("voice.modeEnglish");

  const statusText =
    status === "loading"
      ? t("voice.statusLoading")
      : status === "retrying"
      ? t("voice.statusRetrying")
      : status === "playing"
      ? t("voice.statusPlaying")
      : status === "paused"
      ? t("voice.statusPaused")
      : status === "error"
      ? t("voice.statusError")
      : t("voice.statusReady");

  const hasText = Boolean(text || player.text);

  return (
    <div
      className={`w-full bg-gray-50 dark:bg-slate-800/75 border border-gray-200 dark:border-slate-700 rounded-2xl ${
        compact ? "p-3.5 space-y-2.5" : "p-4 space-y-3"
      } transition-colors`}
    >
      {/* Top Status & Wave Row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <SoundWave active={isPlaying} loading={isLoading} />
          <span
            className={`text-xs font-semibold ${
              isPlaying
                ? "text-emerald-600 dark:text-emerald-400"
                : isLoading
                ? "text-amber-600 dark:text-amber-400"
                : status === "error"
                ? "text-red-500"
                : "text-gray-600 dark:text-slate-300"
            }`}
          >
            {statusText}
          </span>
          {(isPlaying || isPaused || isLoading || player.voiceUsed) && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
              {modeBadge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-slate-400">
          {player.totalChunks > 1 && (status !== "idle" || player.progress > 0) && (
            <span>
              {player.currentChunk}/{player.totalChunks}
            </span>
          )}
          <span>{Math.round(player.progress || 0)}%</span>
        </div>
      </div>

      {/* Smooth Progress Bar */}
      <div className="w-full h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${
            status === "error" ? "bg-red-500" : "bg-emerald-500"
          }`}
          style={{ width: `${Math.min(100, Math.max(0, player.progress || 0))}%` }}
        />
      </div>

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrimaryToggle}
            disabled={!hasText && !isPlaying && !isPaused}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer transition"
          >
            {isPlaying ? (
              <>
                <BsPauseFill size={15} />
                {t("voice.pause")}
              </>
            ) : isPaused ? (
              <>
                <BsPlayFill size={15} />
                {t("voice.resume")}
              </>
            ) : (
              <>
                <BsPlayFill size={15} />
                {t("voice.play")}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStop}
            disabled={status === "idle" && !isLoading}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer transition"
          >
            <BsStopFill size={14} />
            {t("voice.stop")}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            disabled={!hasText}
            title={t("voice.replay")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 text-xs font-semibold disabled:opacity-40 cursor-pointer transition"
          >
            <BsArrowRepeat size={14} />
            {!compact && t("voice.replay")}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setVoiceMuted(!voiceMuted)}
          aria-label={voiceMuted ? t("voice.unmute") : t("voice.mute")}
          title={voiceMuted ? t("voice.unmute") : t("voice.mute")}
          className={`p-2 rounded-lg border transition cursor-pointer ${
            voiceMuted
              ? "bg-red-500/10 border-red-500/30 text-red-500"
              : "border-gray-300 dark:border-slate-600 text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700"
          }`}
        >
          {voiceMuted ? <BsVolumeMute size={16} /> : <BsVolumeUp size={16} />}
        </button>
      </div>

      {/* Live Speed Pills & Volume Slider */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-gray-200/80 dark:border-slate-700/80">
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400 mr-1">
            {t("voice.speed")}:
          </span>
          {SPEED_OPTIONS.map((spd) => {
            const active = Math.abs(voiceRate - spd) < 0.03;
            return (
              <button
                key={spd}
                type="button"
                onClick={() => setVoiceRate(spd)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 hover:border-emerald-400"
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 min-w-[130px]">
          <span className="text-[11px] font-medium text-gray-500 dark:text-slate-400">
            {t("voice.volume")}
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={voiceMuted ? 0 : voiceVolume}
            onChange={(e) => {
              const next = parseFloat(e.target.value);
              if (voiceMuted && next > 0) setVoiceMuted(false);
              setVoiceVolume(next);
            }}
            aria-label={t("voice.volume")}
            className="w-full accent-emerald-600 cursor-pointer h-1.5"
          />
        </div>
      </div>

      {status === "error" && player.error && (
        <div className="flex items-center justify-between gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-3 py-2 text-xs text-red-600 dark:text-red-400">
          <span>{player.error}</span>
          <button
            type="button"
            onClick={() => globalVoiceEngine.retry()}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            {t("common.retry")}
          </button>
        </div>
      )}

      {(!voiceEnabled || voiceMuted) && status === "idle" && (
        <p className="text-[11px] text-amber-600 dark:text-amber-400">
          {voiceMuted ? t("voice.mutedBadge") : t("voice.voiceDisabledNotice")}
        </p>
      )}
    </div>
  );
}

export default VoicePlayer;
