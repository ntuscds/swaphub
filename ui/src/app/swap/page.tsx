import { redirect } from "next/navigation";
import { getAuth } from "@/lib/microsoft-auth";
import { MySwaps } from "@/components/my-swaps";

export default async function Page() {
  const auth = await getAuth();
  if (!auth?.email) redirect("/onboard");
  return <MySwaps inbox />;
}
