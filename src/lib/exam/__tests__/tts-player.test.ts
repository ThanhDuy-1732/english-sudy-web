import { playScript } from "../tts-player";

const voice = (name: string) => ({ name, lang: "en-GB" }) as SpeechSynthesisVoice;

test("a male speaker never gets a voice named Female", async () => {
  const spoken: (string | undefined)[] = [];
  Object.assign(window, {
    SpeechSynthesisUtterance: class { voice?: SpeechSynthesisVoice; onend?: () => void; constructor(public text: string) {} },
    speechSynthesis: {
      getVoices: () => [voice("Google UK English Female"), voice("Google UK English Male")],
      speak: (u: { voice?: SpeechSynthesisVoice; onend?: () => void }) => { spoken.push(u.voice?.name); u.onend?.(); },
    },
  });
  await playScript([{ speaker: "M1", text: "Hi" }, { speaker: "W1", text: "Hello" }]);
  expect(spoken).toEqual(["Google UK English Male", "Google UK English Female"]);
});
