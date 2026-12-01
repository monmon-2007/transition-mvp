import { permanentRedirect } from "next/navigation";

/** /warn has no page of its own; the state hubs live at /warn/{state} and the index at /layoffs. */
export default function WarnIndex() {
  permanentRedirect("/layoffs");
}
