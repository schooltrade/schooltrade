// A failed start, interruption or synthetic ended event must not consume voice.
export function shouldConsumeVoice(once: boolean, mine: boolean, started: boolean, ended: boolean, completed: boolean): boolean {
  return once && !mine && started && ended && !completed;
}