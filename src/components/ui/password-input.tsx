"use client";
import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./input";

export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible,setVisible] = useState(false);
  return <div className="relative">
    <Input {...props} className="pr-12" type={visible ? "text" : "password"} />
    <button type="button" className="absolute right-0 top-0 size-11 grid place-items-center"
      aria-label={(visible ? "Hide" : "Show") + (props.id === "rp-confirm" ? " confirmation password" : " password")}
      aria-controls={props.id} onClick={() => setVisible(!visible)}>
      {visible ? <EyeOff size={20}/> : <Eye size={20}/>}
    </button>
  </div>;
}
