import {genderLabels,type Gender} from '../core/genderIdentity';
import {ageFromBirthday,localDateString} from '../core/characterAges';
import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { DEFAULT_PROMPT } from "../core/settings";
import type { Settings } from "../core/settings";
import { inTauri } from "../core/useLlama";
import BackupPanel from './BackupPanel';

interface Props {
  settings: Settings;
  running: boolean;
  onSave: (s: Settings) => void;
  onClose: () => void;
  backupReady:boolean;
  onBackupBusy:(busy:boolean)=>void;
}

export default function SettingsDrawer({ settings, running, onSave, onClose, backupReady, onBackupBusy }: Props) {
  const [d, setD] = useState<Settings>(settings);
  const [backupBusy,setBackupBusy]=useState(false);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setD((prev) => ({ ...prev, [key]: value }));

  async function browse(key: "exePath" | "modelPath" | "avatarDir") {
    try {
      const picked = await open({
        multiple: false,
        directory: key === "avatarDir",
        filters:
          key === "avatarDir"
            ? undefined
            : key === "modelPath"
              ? [{ name: "GGUF model", extensions: ["gguf"] }]
              : [{ name: "llama-server", extensions: ["exe"] }],
      });
      if (typeof picked === "string") set(key, picked);
    } catch {
      /* dialog cancelled or unavailable */
    }
  }

  return (
    <>
      <div className="scrim" onClick={()=>{if(!backupBusy)onClose();}} />
      <section className="drawer" role="dialog" aria-label="Settings">
        <header className="drawer-head">
          <h2>Settings</h2>
          <button className="btn" disabled={backupBusy} onClick={onClose}>
            Close
          </button>
        </header>

        <div className="drawer-body">
          <BackupPanel ready={backupReady&&!running} onBusy={(value)=>{setBackupBusy(value);onBackupBusy(value);}} />
          <h3>Model</h3>

          <label className="field">
            <span>llama-server file</span>
            <div className="pathrow">
              <input value={d.exePath} onChange={(e) => set("exePath", e.target.value)} spellCheck={false} />
              {inTauri && (
                <button className="btn" onClick={() => browse("exePath")}>
                  Browse
                </button>
              )}
            </div>
          </label>

          <label className="field">
            <span>Model file (.gguf)</span>
            <div className="pathrow">
              <input value={d.modelPath} onChange={(e) => set("modelPath", e.target.value)} spellCheck={false} />
              {inTauri && (
                <button className="btn" onClick={() => browse("modelPath")}>
                  Browse
                </button>
              )}
            </div>
          </label>

          <div className="grid3">
            <label className="field">
              <span>Context size</span>
              <select value={d.ctxSize} onChange={(e) => set("ctxSize", Number(e.target.value))}>
                {[4096, 8192, 12288, 16384].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>GPU layers</span>
              <input type="number" min={0} max={999} value={d.gpuLayers} onChange={(e) => set("gpuLayers", Number(e.target.value))} />
            </label>
            <label className="field">
              <span>Port</span>
              <input type="number" min={1024} max={65535} value={d.port} onChange={(e) => set("port", Number(e.target.value))} />
            </label>
          </div>

          <label className="check">
            <input type="checkbox" checked={d.autoStart} onChange={(e) => set("autoStart", e.target.checked)} />
            <span>Start the model when the app opens</span>
          </label>

          {running && <p className="hint">Model changes apply after you stop and start the model again.</p>}

          <h3>Avatar</h3>

          <label className="field">
            <span>Custom avatar folder (optional)</span>
            <div className="pathrow">
              <input value={d.avatarDir} onChange={(e) => set("avatarDir", e.target.value)} placeholder="Bundled default avatar" spellCheck={false} />
              {inTauri && (
                <button className="btn" onClick={() => browse("avatarDir")}>
                  Browse
                </button>
              )}
            </div>
          </label>

          <p className="hint-soft">Leave the folder empty to use Mana's bundled avatar.</p>
          <button className="btn" onClick={() => set("avatarDir", "")}>Use bundled avatar</button>
          <label className="field"><span>Mana’s Manaverse avatar</span><select aria-label="Mana’s Manaverse avatar" value={d.manaTownAvatar} onChange={e=>set('manaTownAvatar',e.target.value as Settings['manaTownAvatar'])}><option value="modular">My fitted modular avatar — follow equipped look</option><option value="original">Original sprites — white hoodie and loose hair</option></select><small>Uses your saved Mana builder base and appearance links. Actions without a modular animation use the original action sprites.</small></label>

          <h3>{d.charName || "Her"} and you</h3>

          <div className="grid2">
            <label className="field">
              <span>Your name</span>
              <input value={d.userName} onChange={(e) => set("userName", e.target.value)} />
            </label>
            <label className="field">
              <span>Your gender</span>
              <select value={d.userGender} onChange={e=>set('userGender',e.target.value as Gender)}>{Object.entries(genderLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
              <small>Aishi uses this identity too. Unspecified uses your name or they/them.</small>
            </label>
            <label className="field">
              <span>Her name</span>
              <input value={d.charName} onChange={(e) => set("charName", e.target.value)} />
            </label>
          </div>

          <label className="field">
            <span>Your birthday</span>
            <input type="date" value={d.userBirthday} max={localDateString()} onChange={e=>set('userBirthday',e.target.value)}/>
            <small>{ageFromBirthday(d.userBirthday)===undefined?'Optional. Used to calculate Aishi’s age.':`Aishi is ${ageFromBirthday(d.userBirthday)} years old.`}</small>
          </label>

          <label className="field">
            <span>Creativity (temperature): {d.temperature.toFixed(2)}</span>
            <input
              type="range"
              min={0.2}
              max={1.4}
              step={0.05}
              value={d.temperature}
              onChange={(e) => set("temperature", Number(e.target.value))}
            />
          </label>

          <label className="field">
            <span>Character card (use {"{{user}}"} and {"{{char}}"} for the names)</span>
            <textarea rows={14} value={d.systemPrompt} onChange={(e) => set("systemPrompt", e.target.value)} />
          </label>
          <button className="btn" onClick={() => set("systemPrompt", DEFAULT_PROMPT)}>
            Reset character card
          </button>
        </div>

        <footer className="drawer-foot">
          <button
            className="btn primary"
            disabled={backupBusy}
            onClick={() => {
              onSave(d);
              onClose();
            }}
          >
            Save settings
          </button>
        </footer>
      </section>
    </>
  );
}
