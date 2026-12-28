import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LyricsCard, LyricsStage } from "@/components/music/CinematicLyrics";
import { getAudioOutputLatency } from "@/lib/audio-visualizer";

vi.mock("@/lib/audio-visualizer", () => ({ getAudioOutputLatency: vi.fn(() => 0) }));

const lines = [
  { id: "a", time_seconds: 0, text: "Satu langkah bersamamu" },
  { id: "b", time_seconds: 8, text: "Kita melangkah lagi" },
];
let frames: Map<number, FrameRequestCallback>;
let id: number;
function frame() {
  act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(cb => cb(performance.now()));
  });
}

beforeEach(() => {
  frames = new Map();
  id = 0;
  vi.mocked(getAudioOutputLatency).mockReturnValue(0);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.set(++id, cb); return id; });
  vi.stubGlobal("cancelAnimationFrame", (key: number) => frames.delete(key));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("lyrics visual audio clock", () => {
  it("selects a line at its exact timestamp while paused even with output latency", () => {
    vi.mocked(getAudioOutputLatency).mockReturnValue(0.2);
    const audioRef = { current: { currentTime: 8, duration: 20, paused: true } as HTMLAudioElement };
    render(<LyricsStage lines={lines} audioRef={audioRef} duration={20} onSeek={vi.fn()} variant="card" songKey="song" />);
    frame();
    expect(screen.getByRole("button", { name: lines[1].text })).toHaveAttribute("aria-current", "true");
  });
  it.each([true, false])("follows play, pause and seek regardless of verification (%s)", verified => {
    const clock = { currentTime: 0, duration: 20 } as HTMLAudioElement;
    const onSeek = vi.fn();
    render(<LyricsStage lines={lines} audioRef={{ current: clock }} duration={20} onSeek={onSeek} variant="card" songKey="song" verified={verified} />);
    frame();
    const first = screen.getByRole("button", { name: lines[0].text });
    const second = screen.getByRole("button", { name: lines[1].text });
    expect(first.style.getPropertyValue("--kp")).toBe("0.0000");
    clock.currentTime = 1;
    frame();
    const progress = first.style.getPropertyValue("--kp");
    expect(Number(progress)).toBeGreaterThan(0);
    frame(); // paused audio clock: the sweep must not advance on its own
    expect(first.style.getPropertyValue("--kp")).toBe(progress);
    clock.currentTime = 2;
    frame();
    expect(Number(first.style.getPropertyValue("--kp"))).toBeGreaterThan(Number(progress));
    clock.currentTime = 9;
    frame();
    expect(second).toHaveAttribute("aria-current", "true");
    clock.currentTime = 0;
    frame();
    expect(first).toHaveAttribute("aria-current", "true");
    expect(first.style.getPropertyValue("--kp")).toBe("0.0000");
    fireEvent.click(second);
    expect(onSeek).toHaveBeenCalledWith(8);
  });

  it("replaces active lyrics when the song changes and cleans up its clock", () => {
    const audioRef = { current: { currentTime: 1, duration: 20 } as HTMLAudioElement };
    const props = { audioRef, duration: 20, onSeek: vi.fn(), variant: "fullscreen" as const };
    const view = render(<LyricsStage {...props} lines={lines} songKey="first" />);
    frame();
    view.rerender(<LyricsStage {...props} lines={[{ id: "new", time_seconds: 0, text: "Lagu baru" }]} songKey="second" />);
    frame();
    expect(screen.queryByRole("button", { name: lines[0].text })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lagu baru" })).toHaveAttribute("aria-current", "true");
    view.unmount();
    expect(frames.size).toBe(0);
  });

  it("keeps fullscreen and empty-lyrics controls available", () => {
    const onFullscreen = vi.fn();
    const props = { song: { id: "song", title: "Judul", artist: "Artis", cover_url: null }, audioRef: { current: null }, duration: 20, onSeek: vi.fn(), onFullscreen };
    const view = render(<LyricsCard {...props} lines={lines} />);
    fireEvent.click(screen.getByRole("button", { name: "Lirik layar penuh" }));
    expect(onFullscreen).toHaveBeenCalledOnce();
    view.rerender(<LyricsCard {...props} lines={[]} />);
    expect(screen.getByText("Lirik belum ditambahkan untuk lagu ini.")).toBeVisible();
  });
});