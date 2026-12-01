import {headers} from "next/headers";
import {notFound} from "next/navigation";
import {getActiveParties} from "@/lib/parties.server";
import Form from "../submit/SubmitResultContent";
export default async function Page() {
 if(process.env.NODE_ENV!=="development" || (await headers()).get("host")!=="localhost:3000") notFound();
 return <Form parties={await getActiveParties(false)} selectedUnit={{id:1,name:"OCR fixture",code:"01/01/01/001",ward:"Fixture",lga:"Fixture",state:"Fixture"}} unitRequested alreadySubmitted={false} storageReady={false}/>;
}
