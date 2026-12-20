import { NextResponse } from "next/server";
import { budget, filters,listSuccessors,successorTitle } from "@/lib/firmadeal-catalog";
import { rankSuccessors } from "@/lib/firmadeal-match";
import { boundedText } from "@/lib/firmadeal-input";

export async function GET(request:Request) {
  const values = new URL(request.url).searchParams;
  const category = boundedText(values.get("sector"),80);
  const country = boundedText(values.get("country"),2);
  const region = boundedText(values.get("region"),80) || null;
  const type = boundedText(values.get("operation"),45);
  if (!category || !country || !type) return NextResponse.json({matches:[]});
  const {rows,error} = await listSuccessors(filters({sector:category}),100);
  if (error) return NextResponse.json({error:"unavailable"},{status:503});
  const matches = rankSuccessors({category,country,region,type_of_operation:type,asking_price:null},rows).slice(0,3)
    .map(({person,reasons})=>({id:person.id,title:successorTitle(person),budget:budget(person),reasons}));
  return NextResponse.json({matches});
}
