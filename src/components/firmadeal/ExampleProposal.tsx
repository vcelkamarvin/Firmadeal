import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ExampleProposal({ id }: {id: string}) {
  return <aside className="fd-card fd-form" id="betrieb-vorschlagen" aria-labelledby="example-proposal-title">
    <h2 className="fd-small-title" id="example-proposal-title">Ihr Inserat vorbereiten</h2>
    <p>Wir übernehmen Branche und Region in Ihren Entwurf. Es wird keine Nachricht verschickt.</p>
    <Link className="fd-button" href={`/sell?beispiel=${encodeURIComponent(id)}`}>
      Betrieb vorschlagen <ArrowRight size={16} aria-hidden="true"/>
    </Link>
  </aside>;
}
