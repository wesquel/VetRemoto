const { Button, Badge, IconButton, Icon, Dialog, Toast } = window.HaldenHealthDesignSystem_a48a34;

function ConsultScreen({ onLeave }) {
  const [joined, setJoined] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [camOff, setCamOff] = React.useState(false);
  const [confirmEnd, setConfirmEnd] = React.useState(false);
  const [elapsed, setElapsed] = React.useState(0);
  React.useEffect(() => {
    if (!joined) return;
    const id = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(id);
  }, [joined]);
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div style={{ flex: 1, position: "relative", background: "var(--teal-900)", display: "flex", flexDirection: "column" }}>
      <img src="https://picsum.photos/seed/halden-vermeer-call/800/1400" alt="Dr Ilse Vermeer on video"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: joined ? "saturate(.95)" : "saturate(.7) blur(6px)" }} />
      <div style={{ position: "absolute", inset: 0, background: "var(--scrim-top)", height: 180 }}></div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 260, background: "var(--scrim-bottom)" }}></div>

      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 18px" }}>
        <IconButton icon="arrow-left" label="Leave" tone="onMedia" onClick={onLeave} />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {joined ? <Badge tone="live" dot>{mmss}</Badge> : <Badge tone="pending">Waiting room</Badge>}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "0 9px", height: 24, borderRadius: "var(--radius-pill)", background: "rgb(255 255 255 / .16)", color: "#fff", fontSize: "12px", fontWeight: 600 }}>
            <Icon name="lock-simple" size={12} />Encrypted
          </span>
        </div>
      </div>

      {!joined ? (
        <div style={{ position: "relative", margin: "auto", padding: "0 24px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <img src="https://picsum.photos/seed/halden-vermeer/160/160" alt="Dr Ilse Vermeer" style={{ width: 76, height: 76, borderRadius: "var(--radius-pill)", objectFit: "cover", border: "2px solid rgb(255 255 255 / .3)" }} />
          <div>
            <p style={{ fontSize: "var(--text-title-m-size)", fontWeight: 600, color: "#fff" }}>Dr Ilse Vermeer</p>
            <p style={{ fontSize: "14px", color: "rgb(255 255 255 / .78)" }}>Cardiology, 09:20 consultation</p>
          </div>
          <p style={{ fontSize: "13.5px", color: "rgb(255 255 255 / .72)", maxWidth: "34ch" }}>Your clinician is finishing another consultation and is running about 6 minutes late.</p>
          <Button size="l" iconLeft="video-camera" onClick={() => setJoined(true)}>Join now</Button>
        </div>
      ) : null}

      <div style={{ position: "absolute", right: 16, top: 68, width: 96, height: 128, borderRadius: "var(--radius-lg)", overflow: "hidden", border: "1px solid rgb(255 255 255 / .28)", background: "var(--teal-800)" }}>
        {camOff
          ? <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "rgb(255 255 255 / .6)" }}><Icon name="video-camera-slash" size={22} /></div>
          : <img src="https://picsum.photos/seed/halden-marit-selfview/200/280" alt="Your camera" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      </div>

      {joined ? (
        <div style={{ position: "absolute", left: 16, right: 16, bottom: 96 }}>
          <Toast tone="info" title="Dr Vermeer shared your blood panel" message="Full blood count, 2 May. It stays in your record after the call." style={{ maxWidth: "none" }} />
        </div>
      ) : null}

      <div style={{ position: "relative", marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: "0 18px 28px" }}>
        <IconButton icon={muted ? "microphone-slash" : "microphone"} label={muted ? "Unmute" : "Mute"} size="l" shape="round" tone="onMedia" onClick={() => setMuted(!muted)} />
        <IconButton icon={camOff ? "video-camera-slash" : "video-camera"} label={camOff ? "Turn camera on" : "Turn camera off"} size="l" shape="round" tone="onMedia" onClick={() => setCamOff(!camOff)} />
        <IconButton icon="chat-circle-text" label="Chat" size="l" shape="round" tone="onMedia" />
        <IconButton icon="phone-x" label="End consultation" size="l" shape="round" tone="onMedia" onClick={() => setConfirmEnd(true)}
          style={{ background: "var(--red-500)", color: "#fff" }} />
      </div>

      <Dialog open={confirmEnd} tone="danger" width={340} onClose={() => setConfirmEnd(false)}
        title="End the consultation?"
        description="Dr Vermeer can still send notes and prescriptions afterwards."
        footer={<><Button variant="secondary" size="s" onClick={() => setConfirmEnd(false)}>Stay</Button><Button variant="danger" size="s" onClick={onLeave}>End consultation</Button></>} />
    </div>
  );
}

window.ConsultScreen = ConsultScreen;
