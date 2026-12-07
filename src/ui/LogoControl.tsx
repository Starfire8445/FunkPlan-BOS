import { useRef } from "react";
import { Upload, Trash2 } from "lucide-react";
import { safeLogo } from "../lib/sanitize";
import { useStore } from "../state/store";
import { Button } from "./common";
export function LogoControl({
  value,
  onChange,
}: {
  value: string;
  onChange: (logo: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="project-logo-control">
      {value && <img className="settings-logo" src={value} alt="Projektlogo" />}
      <div className="button-row">
        <Button icon={Upload} onClick={() => ref.current?.click()}>
          Projektlogo hochladen
        </Button>
        {value && (
          <Button
            icon={Trash2}
            aria-label="Projektlogo entfernen"
            onClick={() => onChange("")}
          />
        )}
      </div>
      <input
        hidden
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > 2 * 1024 * 1024) {
            useStore
              .getState()
              .notify("Das Logo darf höchstens 2 MB groß sein.");
            return;
          }
          try {
            const data = await new Promise<string>((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result));
              r.onerror = reject;
              r.readAsDataURL(file);
            });
            onChange(safeLogo(data));
          } catch {
            useStore.getState().notify("Das Logo konnte nicht gelesen werden.");
          }
        }}
      />
    </div>
  );
}
