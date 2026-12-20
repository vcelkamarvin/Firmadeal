import { redirect } from "next/navigation";

export default async function Page({searchParams}: {searchParams:Promise<{payment_success?:string}>}) {
  const {payment_success} = await searchParams;
  redirect(payment_success ? "/konto?payment=return" : "/konto");
}
