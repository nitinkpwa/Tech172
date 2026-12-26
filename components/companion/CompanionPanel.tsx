import { MessageCircle, Mic, Minus, Send, Volume2, VolumeX, X } from 'lucide-react';

export type Bubble = { id: string; role: 'user' | 'assistant'; content: string };
export type AudioMode = 'off' | 'on' | 'muted';
type PanelMode = 'open' | 'min';

export default function CompanionPanel({
  mode, messages, draft, busy, audio, canTalk, canHear, listening, whatsappHref, offerWhatsapp,
  onDraft, onSend, onAudio, onMic, onMinimise, onClose, onExpand,
}: {
  mode: PanelMode;
  messages: Bubble[];
  draft: string;
  busy: boolean;
  audio: AudioMode;
  canTalk: boolean;
  canHear: boolean;
  listening: boolean;
  whatsappHref: string;
  offerWhatsapp: boolean;
  onDraft: (value: string) => void;
  onSend: () => void;
  onAudio: () => void;
  onMic: () => void;
  onMinimise: () => void;
  onClose: () => void;
  onExpand: () => void;
}) {
  const last = messages.at(-1);
  if (mode === 'min') {
    return <div className="pointer-events-auto border border-white/15 bg-ink/85 p-3 text-paper shadow-[0_12px_40px_rgba(0,0,0,.35)] backdrop-blur-md">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onExpand} className="min-w-0 flex-1 truncate text-left text-sm text-paper/90">{last?.content || 'Tech 172 companion'}</button>
        <button type="button" onClick={onExpand} className="px-2 py-1 text-[0.68rem] uppercase tracking-[0.14em] text-mute hover:text-paper">Open</button>
        <button type="button" onClick={onClose} aria-label="Close conversation" className="px-1 text-mute hover:text-paper"><X size={14} /></button>
      </div>
    </div>;
  }

  return <div className="pointer-events-auto flex max-h-[min(24rem,52dvh)] flex-col border border-white/15 bg-ink/85 text-paper shadow-[0_16px_48px_rgba(0,0,0,.4)] backdrop-blur-md" role="dialog" aria-label="Tech 172 Space Companion">
    <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
      <p className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">Companion</p>
      <div className="flex items-center">
        <button type="button" onClick={onMinimise} aria-label="Minimise conversation" className="px-1.5 py-1 text-mute hover:text-paper"><Minus size={15} /></button>
        <button type="button" onClick={onClose} aria-label="Close conversation" className="px-1.5 py-1 text-mute hover:text-paper"><X size={15} /></button>
      </div>
    </div>
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-3">
      {messages.map(message => <p key={message.id} className={`max-w-[95%] px-2.5 py-1.5 text-sm leading-relaxed ${message.role === 'user' ? 'ml-auto bg-white/10 text-paper' : 'mr-auto text-paper/90'}`}>{message.content}</p>)}
      {busy && <p className="text-sm text-mute">Thinking…</p>}
      {audio === 'off' && <p className="text-xs leading-relaxed text-mute">Want me to say this out loud? Audio stays off until you turn it on.</p>}
      {listening && <p className="text-xs uppercase tracking-[0.14em] text-paper/80">Listening</p>}
    </div>
    <form className="border-t border-white/10 p-2.5" onSubmit={event => { event.preventDefault(); onSend(); }}>
      <div className="flex items-center gap-1.5">
        <input value={draft} onChange={event => onDraft(event.target.value)} maxLength={500} enterKeyHint="send" aria-label="Message the companion" placeholder="Ask about a service" className="min-w-0 flex-1 border border-white/15 bg-transparent px-2.5 py-2 text-sm text-paper outline-none placeholder:text-mute/70" />
        <button type="button" onClick={onMic} disabled={!canHear} aria-pressed={listening} aria-label={listening ? 'Stop microphone' : 'Speak'} title={canHear ? 'Speak' : 'Voice input is not available in this browser'} className={`grid h-9 w-9 shrink-0 place-items-center border text-paper disabled:opacity-40 ${listening ? 'border-paper bg-white/10' : 'border-white/20'}`}><Mic size={15} /></button>
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="grid h-9 w-9 shrink-0 place-items-center bg-paper text-ink disabled:opacity-40"><Send size={15} /></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={`btn !px-3 !py-2 ${offerWhatsapp ? 'btn-acid' : 'btn-ghost'}`}><MessageCircle size={14} /> Talk to Tech 172</a>
        <button type="button" onClick={onAudio} disabled={!canTalk} aria-pressed={audio === 'on'} className="inline-flex items-center gap-1.5 border border-white/20 px-2.5 py-2 text-[0.68rem] uppercase tracking-[0.14em] text-paper disabled:opacity-40">
          {audio === 'on' ? <Volume2 size={13} /> : <VolumeX size={13} />}
          {!canTalk ? 'No voice' : audio === 'off' ? 'Enable audio' : audio === 'on' ? 'Mute' : 'Unmute'}
        </button>
      </div>
    </form>
  </div>;
}
